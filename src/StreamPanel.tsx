import { useState } from 'react';
import { ArrowUpRight, AudioLines, CircleStop, Mic, Radio, Sparkles, Upload } from 'lucide-react';
import type { Language, RecapLevel } from './domain';
import type { StreamController } from './useStream';

export function StreamPanel({ stream, match, windowMinutes, language, level }: {
  stream: StreamController; match: string; windowMinutes: number | 'all'; language: Language; level: RecapLevel;
}) {
  const [url,setUrl] = useState('');
  const [linkError,setLinkError] = useState('');
  const connected = stream.status === 'capturing';
  function openLink() {
    try {
      const target = new URL(url);
      if (!['http:','https:'].includes(target.protocol)) throw new Error();
      window.open(target.href,'_blank','noopener,noreferrer');
      setLinkError('');
    } catch { setLinkError('Enter a valid http or https stream link.'); }
  }
  return <section className="stream-panel" aria-label="Connect a live stream">
    <div className="stream-panel-head"><div className="stream-icon"><Radio size={20}/></div><div><span className="stream-kicker">LIVE ANALYSIS AGENT</span><h2>What did I miss?</h2></div><span className={`stream-status ${connected?'connected':''}`}>{connected?'ANALYZING':stream.status==='connecting'?'CONNECTING':'READY'}</span></div>
    <p>Open a stream, then share its browser tab with tab audio enabled. The agent transcribes commentary, identifies spoken moments, and builds a catch-up from captured audio.</p>
    <div className="stream-link-row"><input type="url" value={url} onChange={event=>setUrl(event.target.value)} placeholder="Paste a stream link" aria-label="Stream link"/><button onClick={openLink} disabled={!url}><ArrowUpRight size={16}/> Open</button></div>
    {linkError&&<p className="stream-error">{linkError}</p>}
    <div className="stream-controls">{connected?<button className="stop-stream" onClick={stream.stop}><CircleStop size={16}/> Stop agent</button>:<><button className="connect-stream" onClick={()=>stream.begin('tab',match)} disabled={stream.configured===false||stream.status==='connecting'}><AudioLines size={16}/> Start agent from tab</button><button onClick={()=>stream.begin('microphone',match)} disabled={stream.configured===false||stream.status==='connecting'}><Mic size={16}/> Use microphone</button></>}</div>
    <label className="upload-stream"><Upload size={15}/> Or analyze a short audio/video clip<input type="file" accept=".webm,.ogg,.mp3,.mp4,.m4a,.wav,.flac,audio/*,video/mp4" onChange={event=>{const file=event.target.files?.[0];if(file)stream.upload(file,match);event.target.value='';}}/></label>
    {stream.configured===false&&<div className="stream-hint">Set GROQ_API_KEY on the local server and restart it to enable the agent. A stream link alone does not provide audio; browser tab sharing and permission are required.</div>}
    {stream.error&&<div className="stream-error" role="alert">{stream.error}</div>}
    {(stream.segments.length>0||connected)&&<div className="capture-status"><span className="capture-dot"/>{stream.busy?'Analyzing audio…':connected?'Agent listening for moments…':'Capture stopped'} <span>{stream.segments.length} transcript segment{stream.segments.length===1?'':'s'}</span></div>}
    {stream.moments.length>0&&<div className="stream-moments"><span className="stream-kicker"><Sparkles size={13}/> SPOKEN MOMENTS</span>{stream.moments.map((moment,index)=><div key={`${moment.at}-${index}`} className="stream-moment"><strong>{moment.title}</strong><p>{moment.detail}</p><small>Heard: “{moment.evidence}”</small></div>)}</div>}
    {stream.segments.length>0&&<div className="stream-recap-area"><button className="stream-recap-button" disabled={stream.busy} onClick={()=>stream.makeRecap(match,windowMinutes,language,level)}>Catch me up from this stream</button><small>Uses commentary captured {windowMinutes==='all'?'since connecting':`in the last ${windowMinutes} minutes`}. The agent cannot see video or verify the transcript against an official score feed.</small>{stream.recapText&&<div className="stream-recap"><span>FROM CAPTURED AUDIO · {language.toUpperCase()}</span><p>{stream.recapText}</p></div>}</div>}
  </section>;
}
