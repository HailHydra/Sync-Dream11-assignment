import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Copy, LogOut, MessageCircle, Mic, MicOff, Plus, Send, Users, Zap } from 'lucide-react';
import type { LiveFixture } from './liveFeed';
import type { StreamMoment } from './useStream';

type Participant = { id: string; name: string; active: boolean; voice: boolean };
type RoomEvent = { id: string; kind: 'chat' | 'reaction' | 'moment'; text: string; by: string; participantId: string; at: string };
type RoomState = { id: string; fixtureId: string; participants: Participant[]; events: RoomEvent[] };
type Session = { roomId: string; participantId: string; token: string };
type Signal = { type: 'signal'; from: string; kind: 'offer' | 'answer' | 'ice'; data: RTCSessionDescriptionInit | RTCIceCandidateInit };

async function responseJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Room request failed.');
  return data;
}

export function RoomPanel({ fixture, aiMoments }: { fixture: LiveFixture; aiMoments: StreamMoment[] }) {
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('room') || '');
  const [name, setName] = useState(() => localStorage.getItem('sync-display-name') || '');
  const [session, setSession] = useState<Session | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [connection, setConnection] = useState<'offline' | 'connecting' | 'live'>('offline');
  const [chat, setChat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const sourceRef = useRef<EventSource | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const audioRef = useRef(new Map<string, HTMLAudioElement>());
  const pendingIceRef = useRef(new Map<string, RTCIceCandidateInit[]>());
  const voiceRef = useRef(false);

  function inviteUrl(id: string) {
    const url = new URL(location.href);
    url.searchParams.set('match', fixture.id);
    url.searchParams.set('room', id);
    return url.href;
  }
  function setRoomUrl(id: string | null) {
    const url = new URL(location.href);
    if (id) url.searchParams.set('room', id);
    else url.searchParams.delete('room');
    history.replaceState(null, '', url);
  }
  async function post(path: string, payload: Record<string, unknown>, current = session) {
    if (!current) throw new Error('Join a room first.');
    return responseJson(await fetch(`/api/rooms/${current.roomId}/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, participantId: current.participantId, token: current.token }),
    }));
  }
  function closePeer(id: string) {
    peersRef.current.get(id)?.close();
    peersRef.current.delete(id);
    const audio = audioRef.current.get(id);
    if (audio) { audio.pause(); audio.srcObject = null; audio.remove(); audioRef.current.delete(id); }
    pendingIceRef.current.delete(id);
  }
  function closeVoice() {
    voiceRef.current = false;
    setVoiceEnabled(false);
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    for (const id of peersRef.current.keys()) closePeer(id);
  }
  async function signal(current: Session, to: string, kind: Signal['kind'], data: unknown) {
    try { await post('signal', { to, kind, data }, current); }
    catch (cause) { setVoiceError(cause instanceof Error ? cause.message : 'Voice connection failed.'); }
  }
  async function ensurePeer(id: string, current: Session, offer: boolean) {
    const existing = peersRef.current.get(id);
    if (existing) return existing;
    const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    peersRef.current.set(id, peer);
    streamRef.current?.getTracks().forEach(track => peer.addTrack(track, streamRef.current!));
    peer.onicecandidate = event => { if (event.candidate) void signal(current, id, 'ice', event.candidate.toJSON()); };
    peer.ontrack = event => {
      let audio = audioRef.current.get(id);
      if (!audio) { audio = document.createElement('audio'); audio.autoplay = true; audio.style.display = 'none'; document.body.appendChild(audio); audioRef.current.set(id, audio); }
      audio.srcObject = event.streams[0];
      void audio.play().catch(() => setVoiceError('Tap the voice button again to allow audio playback.'));
    };
    peer.onconnectionstatechange = () => { if (peer.connectionState === 'failed') setVoiceError('Voice could not connect on this network. Chat is still available.'); };
    if (offer) {
      const description = await peer.createOffer();
      await peer.setLocalDescription(description);
      await signal(current, id, 'offer', description);
    }
    return peer;
  }
  async function flushIce(id: string, peer: RTCPeerConnection) {
    const queued = pendingIceRef.current.get(id) || [];
    pendingIceRef.current.delete(id);
    for (const candidate of queued) await peer.addIceCandidate(candidate).catch(() => undefined);
  }
  async function handleSignal(message: Signal, current: Session) {
    if (!voiceRef.current || !streamRef.current) return;
    try {
      const peer = await ensurePeer(message.from, current, false);
      if (message.kind === 'offer') {
        await peer.setRemoteDescription(message.data as RTCSessionDescriptionInit);
        await flushIce(message.from, peer);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await signal(current, message.from, 'answer', answer);
      } else if (message.kind === 'answer') {
        await peer.setRemoteDescription(message.data as RTCSessionDescriptionInit);
        await flushIce(message.from, peer);
      } else {
        const candidate = message.data as RTCIceCandidateInit;
        if (peer.remoteDescription) await peer.addIceCandidate(candidate);
        else pendingIceRef.current.set(message.from, [...(pendingIceRef.current.get(message.from) || []), candidate]);
      }
    } catch { setVoiceError('Voice negotiation failed. Try leaving and rejoining voice.'); }
  }
  function syncVoicePeers(participants: Participant[], current: Session) {
    const active = new Set(participants.filter(person => person.id !== current.participantId && person.active && person.voice).map(person => person.id));
    for (const id of peersRef.current.keys()) if (!active.has(id)) closePeer(id);
    if (!voiceRef.current || !streamRef.current) return;
    for (const id of active) if (current.participantId < id && !peersRef.current.has(id)) void ensurePeer(id, current, true).catch(() => setVoiceError('Could not start voice with a friend.'));
  }

  useEffect(() => {
    if (!session) return;
    const current = session;
    setConnection('connecting');
    const source = new EventSource(`/api/rooms/${current.roomId}/events?participantId=${encodeURIComponent(current.participantId)}&token=${encodeURIComponent(current.token)}`);
    sourceRef.current = source;
    source.onopen = () => { setConnection('live'); setError(''); };
    source.onerror = () => setConnection('connecting');
    source.onmessage = event => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'state') { setRoom(payload.room); syncVoicePeers(payload.room.participants, current); }
        else if (payload.type === 'event') setRoom(old => old ? { ...old, events: [...old.events, payload.event].slice(-100) } : old);
        else if (payload.type === 'signal') void handleSignal(payload, current);
      } catch { setError('Room update could not be read.'); }
    };
    return () => {
      source.close();
      if (sourceRef.current === source) sourceRef.current = null;
      closeVoice();
      void fetch(`/api/rooms/${current.roomId}/leave`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ participantId: current.participantId, token: current.token }), keepalive: true }).catch(() => undefined);
    };
  }, [session]);

  async function enterRoom(create: boolean) {
    setBusy(true); setError('');
    try {
      const roomCode = code.trim().toUpperCase();
      if (!create && !/^[A-F0-9]{8}$/.test(roomCode)) throw new Error('Enter an 8-character room code.');
      const endpoint = create ? '/api/rooms' : `/api/rooms/${roomCode}/join`;
      const data = await responseJson(await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fixtureId: fixture.id, name: name.trim() || 'Fan' }) }));
      const next = { roomId: data.room.id, participantId: data.participantId, token: data.token };
      setRoom(data.room); setSession(next); setCode(data.room.id); setRoomUrl(data.room.id);
      if (name.trim()) localStorage.setItem('sync-display-name', name.trim());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not open the room.'); }
    finally { setBusy(false); }
  }
  async function sendMessage(kind: RoomEvent['kind'], text: string) {
    if (!text.trim()) return;
    try { await post('messages', { kind, text: text.trim() }); setChat(''); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Message could not be sent.'); }
  }
  async function toggleVoice() {
    if (!session) return;
    setVoiceError('');
    if (voiceRef.current) { closeVoice(); await post('voice', { enabled: false }).catch(() => undefined); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setVoiceError('Voice requires HTTPS or localhost in a supported browser.'); return; }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = media; voiceRef.current = true; setVoiceEnabled(true);
      await post('voice', { enabled: true });
      if (room) syncVoicePeers(room.participants, session);
    } catch (cause) { closeVoice(); setVoiceError(cause instanceof Error ? cause.message : 'Microphone permission was not granted.'); }
  }
  async function leaveRoom() {
    if (!session) return;
    const current = session;
    sourceRef.current?.close();
    closeVoice();
    await post('leave', {}, current).catch(() => undefined);
    setSession(null); setRoom(null); setConnection('offline'); setRoomUrl(null); setCode('');
  }

  const invite = room ? inviteUrl(room.id) : '';
  const active = room?.participants.filter(person => person.active) || [];
  const moments = room?.events.filter(event => event.kind === 'moment') || [];
  const conversation = room?.events.filter(event => event.kind !== 'moment') || [];
  const latestAiMoment = aiMoments.at(-1);

  return <section className="room-panel" aria-label="Watch with friends">
    <div className="room-heading"><span className="room-icon"><Users size={22}/></span><div><span className="sp-kicker">SYNC ROOMS · FREE DEMO</span><h2>Watch together</h2><p>Friends join the room while each watches their own authorized stream.</p></div></div>
    {!session ? <div className="room-entry"><div className="room-entry-fields"><label>Your name<input value={name} maxLength={32} onChange={event => setName(event.target.value)} placeholder="How friends will see you"/></label><label>Invite code <span>(if joining)</span><input value={code} maxLength={8} onChange={event => setCode(event.target.value.toUpperCase())} placeholder="8-character code"/></label></div><div className="room-entry-actions"><button className="room-primary" disabled={busy} onClick={() => void enterRoom(false)}><ArrowRight size={17}/> Join room</button><button disabled={busy} onClick={() => void enterRoom(true)}><Plus size={17}/> Create a room</button></div><small>Free rooms hold up to 8 friends. Live chat, reactions and shared moments work without a stream analysis key.</small></div> : <>
      <div className="room-live-top"><span className="room-live-state"><i/>{connection === 'live' ? 'Room live' : 'Connecting…'}</span><span>{active.length} / 8 here</span><button onClick={() => void leaveRoom()}><LogOut size={15}/> Leave</button></div>
      <div className="room-invite"><label>Invite friends<input readOnly value={invite} onFocus={event => event.target.select()}/></label><button onClick={() => { if (!navigator.clipboard) { setError('Select the invite link to copy it.'); return; } void navigator.clipboard.writeText(invite).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }).catch(() => setError('Select the invite link to copy it.')); }}><Copy size={16}/>{copied ? 'Copied' : 'Copy link'}</button></div>
      <div className="room-people"><span className="room-subtitle">IN THE ROOM</span><div>{room?.participants.map(person => <span key={person.id} className={person.active ? 'active' : ''}><i/>{person.name}{person.id === session.participantId ? ' (you)' : ''}{person.voice && <Mic size={12}/>}</span>)}</div></div>
      <div className="room-actions"><button className={voiceEnabled ? 'room-voice-on' : ''} onClick={() => void toggleVoice()}>{voiceEnabled ? <MicOff size={17}/> : <Mic size={17}/>} {voiceEnabled ? 'Leave voice' : 'Join voice'}</button><span>Voice needs microphone permission and a secure connection.</span></div>
      {voiceError && <p className="room-error" role="alert">{voiceError}</p>}
      <div className="room-social"><div className="room-chat"><span className="room-subtitle"><MessageCircle size={14}/> LIVE CHAT</span><div className="room-chat-log">{conversation.length ? conversation.map(event => <p key={event.id}><strong>{event.by}</strong><span>{event.text}</span></p>) : <p className="room-empty">Say hi to your friends.</p>}</div><form onSubmit={event => { event.preventDefault(); void sendMessage('chat', chat); }}><input value={chat} maxLength={240} onChange={event => setChat(event.target.value)} placeholder="Message the room" aria-label="Message the room"/><button type="submit" disabled={!chat.trim()} aria-label="Send message"><Send size={17}/></button></form><div className="room-reactions" aria-label="Quick reactions">{['🔥', '🙌', '😱', '👏', '❤️'].map(emoji => <button key={emoji} onClick={() => void sendMessage('reaction', emoji)} aria-label={`React ${emoji}`}>{emoji}</button>)}</div></div><div className="room-timeline"><span className="room-subtitle"><Zap size={14}/> SHARED MOMENTS</span><div className="room-timeline-card"><small>DEMO MATCH UPDATE</small><strong>{fixture.moment}</strong><span>{fixture.clock} · {fixture.score}</span></div>{moments.map(event => <div className="room-timeline-card" key={event.id}><small>{event.by} · {new Date(event.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small><strong>{event.text}</strong></div>)}<button onClick={() => void sendMessage('moment', fixture.moment)}>Share match update</button>{latestAiMoment && <button onClick={() => void sendMessage('moment', `${latestAiMoment.title}: ${latestAiMoment.detail}`)}>Share latest agent moment</button>}</div></div>
    </>}
    {error && <p className="room-error" role="alert">{error}</p>}
  </section>;
}
