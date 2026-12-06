import { useEffect, useRef, useState } from 'react';
import type { Language, RecapLevel } from './domain';

export type StreamSegment = { at: string; text: string };
export type StreamMoment = { at: string; title: string; detail: string; evidence: string };
type CaptureStatus = 'idle' | 'connecting' | 'capturing';

async function responseJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Stream request failed.');
  return data;
}

export function useStream() {
  const [configured,setConfigured] = useState<boolean|null>(null);
  const [status,setStatus] = useState<CaptureStatus>('idle');
  const [source,setSource] = useState<'tab'|'microphone'|'clip'|null>(null);
  const [segments,setSegments] = useState<StreamSegment[]>([]);
  const [moments,setMoments] = useState<StreamMoment[]>([]);
  const [recapText,setRecapText] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [startedAt,setStartedAt] = useState<string|null>(null);
  const recorderRef = useRef<MediaRecorder|null>(null);
  const captureRef = useRef<MediaStream|null>(null);
  const pendingRef = useRef<Promise<void>>(Promise.resolve());
  const rotationRef = useRef<number|null>(null);
  const shouldCaptureRef = useRef(false);

  useEffect(() => {
    fetch('/api/status').then(responseJson).then(data=>setConfigured(Boolean(data.groqConfigured))).catch(()=>setConfigured(false));
    return () => { shouldCaptureRef.current=false; if(rotationRef.current!==null) window.clearTimeout(rotationRef.current); recorderRef.current?.stop(); captureRef.current?.getTracks().forEach(track=>track.stop()); };
  }, []);

  async function transcribe(blob: Blob, name: string, match: string) {
    if (!blob.size) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file',blob,name);
      const data = await responseJson(await fetch('/api/stream/transcribe',{method:'POST',body:form}));
      if (data.text) {
        const segment={at:new Date().toISOString(),text:String(data.text)};
        setSegments(old=>[...old,segment]);
        setError('');
        try {
          const analysis = await responseJson(await fetch('/api/stream/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({match,transcript:segment.text,at:segment.at})}));
          if (Array.isArray(analysis.moments)) setMoments(old=>[...old,...analysis.moments]);
        } catch (cause) { setError(cause instanceof Error?`Moment analysis: ${cause.message}`:'Moment analysis failed.'); }
      }
      setRecapText('');
    } catch (cause) { setError(cause instanceof Error?cause.message:'Audio transcription failed.'); }
    finally { setBusy(false); }
  }

  async function begin(kind:'tab'|'microphone',match:string) {
    setError('');
    setRecapText('');
    if (!configured) { setError('Set GROQ_API_KEY on the server, then restart it.'); return; }
    if (!('MediaRecorder' in window)) { setError('This browser cannot record audio. Upload a clip instead.'); return; }
    setStatus('connecting');
    try {
      const capture = kind==='tab'
        ? await navigator.mediaDevices.getDisplayMedia({video:true,audio:true})
        : await navigator.mediaDevices.getUserMedia({audio:true});
      if (!capture.getAudioTracks().length) {
        capture.getTracks().forEach(track=>track.stop());
        throw new Error(kind==='tab'?'Choose a browser tab and enable “Share tab audio”.':'No microphone audio was provided.');
      }
      const audio = new MediaStream(capture.getAudioTracks());
      const preferred = ['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
      captureRef.current = capture;
      setSource(kind);
      setStartedAt(new Date().toISOString());
      setSegments([]);
      setMoments([]);
      shouldCaptureRef.current=true;
      const recordPart=()=>{
        if (!shouldCaptureRef.current || !audio.getAudioTracks().some(track=>track.readyState==='live')) return;
        const recorder = preferred ? new MediaRecorder(audio,{mimeType:preferred}) : new MediaRecorder(audio);
        const blobs:Blob[]=[];
        recorderRef.current=recorder;
        recorder.ondataavailable=event=>{ if(event.data.size) blobs.push(event.data); };
        recorder.onstop=()=>{
          if(rotationRef.current!==null) { window.clearTimeout(rotationRef.current); rotationRef.current=null; }
          if(blobs.length) {
            const blob=new Blob(blobs,{type:recorder.mimeType});
            const extension=blob.type.includes('mp4')?'mp4':blob.type.includes('ogg')?'ogg':'webm';
            pendingRef.current=pendingRef.current.then(()=>transcribe(blob,`stream-${Date.now()}.${extension}`,match));
          }
          if(shouldCaptureRef.current) recordPart();
          else { capture.getTracks().forEach(track=>track.stop()); recorderRef.current=null; captureRef.current=null; setStatus('idle'); }
        };
        recorder.start();
        rotationRef.current=window.setTimeout(()=>{ if(recorder.state!=='inactive') recorder.stop(); },20000);
      };
      capture.getTracks().forEach(track=>track.addEventListener('ended',()=>stop(),{once:true}));
      recordPart();
      setStatus('capturing');
    } catch (cause) { shouldCaptureRef.current=false; captureRef.current?.getTracks().forEach(track=>track.stop()); captureRef.current=null; setStatus('idle'); setError(cause instanceof Error?cause.message:'Could not connect to audio.'); }
  }

  function stop() {
    shouldCaptureRef.current=false;
    if(rotationRef.current!==null) { window.clearTimeout(rotationRef.current); rotationRef.current=null; }
    const recorder=recorderRef.current;
    if(recorder && recorder.state!=='inactive') recorder.stop();
    captureRef.current?.getTracks().forEach(track=>track.stop());
    setStatus('idle');
  }

  async function upload(file:File,match:string) {
    setSource('clip');
    setStartedAt(new Date().toISOString());
    setError('');
    const extension=file.name.split('.').pop()?.toLowerCase()||'webm';
    if(!['webm','ogg','mp3','mp4','m4a','wav','flac'].includes(extension)) { setError('Choose a WebM, OGG, MP3, MP4, M4A, WAV, or FLAC clip.'); return; }
    setSegments([]);
    setMoments([]);
    await transcribe(file,file.name,match);
  }

  async function makeRecap(match:string,windowMinutes:number|'all',language:Language,level:RecapLevel) {
    setError('');
    setBusy(true);
    try {
      const since=windowMinutes==='all'?0:Date.now()-windowMinutes*60000;
      const chosen=segments.filter(segment=>new Date(segment.at).getTime()>=since);
      if(!chosen.length) throw new Error('No captured audio falls in that time window yet.');
      const data=await responseJson(await fetch('/api/stream/recap',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({match,language,level,segments:chosen})}));
      setRecapText(String(data.recap));
    } catch (cause) { setError(cause instanceof Error?cause.message:'Could not create the catch-up.'); }
    finally { setBusy(false); }
  }

  return {configured,status,source,segments,moments,recapText,busy,error,startedAt,begin,stop,upload,makeRecap,clearRecap:()=>setRecapText('')};
}
export type StreamController = ReturnType<typeof useStream>;
