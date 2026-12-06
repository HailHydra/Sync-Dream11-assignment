const GROQ_BASE = 'https://api.groq.com/openai/v1';
const AUDIO_MODEL = 'whisper-large-v3-turbo';
const RECAP_MODEL = 'openai/gpt-oss-120b';
const MAX_AUDIO_BYTES = 24 * 1024 * 1024;
const MAX_JSON_BYTES = 96 * 1024;

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function readLimited(req, limit) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > limit) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    return req.body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req, limit) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return JSON.parse((await readLimited(req, limit)).toString('utf8'));
}

async function groqRequest(path, options, fetchImpl) {
  const response = await fetchImpl(`${GROQ_BASE}${path}`, { ...options, signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw Object.assign(new Error(`Groq request failed (${response.status}).`), { status: 502 });
  return response.json();
}

export function createApi({ fetchImpl = fetch, getKey = () => process.env.GROQ_API_KEY } = {}) {
  return async function handleApi(req, res, pathname) {
    if (!pathname.startsWith('/api/')) return false;
    if (pathname === '/api/status' && req.method === 'GET') {
      json(res, 200, { groqConfigured: Boolean(getKey()) });
      return true;
    }
    const key = getKey();
    if (!key) { json(res, 503, { error: 'Set GROQ_API_KEY on the server to use stream catch-up.' }); return true; }
    try {
      if (pathname === '/api/stream/transcribe' && req.method === 'POST') {
        const type = req.headers['content-type'] || '';
        if (!type.startsWith('multipart/form-data;')) { json(res, 415, { error: 'Send an audio file as multipart form data.' }); return true; }
        const body = await readLimited(req, MAX_AUDIO_BYTES);
        const form = await new Request('http://local/upload', { method:'POST', headers:{ 'content-type':type }, body }).formData();
        const file = form.get('file');
        if (!file || typeof file === 'string' || !file.size) { json(res, 400, { error:'An audio file is required.' }); return true; }
        const extension = String(file.name).split('.').pop()?.toLowerCase();
        if (!['webm','ogg','mp3','mp4','m4a','wav','flac'].includes(extension)) { json(res, 415, { error:'Use WebM, OGG, MP3, MP4, M4A, WAV, or FLAC audio.' }); return true; }
        const upload = new FormData();
        upload.append('model', AUDIO_MODEL);
        upload.append('response_format', 'json');
        upload.append('file', file, file.name);
        const result = await groqRequest('/audio/transcriptions', { method:'POST', headers:{ Authorization:`Bearer ${key}` }, body:upload }, fetchImpl);
        json(res, 200, { text: typeof result.text === 'string' ? result.text.trim() : '' });
        return true;
      }
      if (pathname === '/api/stream/recap' && req.method === 'POST') {
        if (!String(req.headers['content-type'] || '').startsWith('application/json')) { json(res, 415, { error:'Send JSON.' }); return true; }
        const input = await readJsonBody(req, MAX_JSON_BYTES);
        const language = ['en','hi','hinglish'].includes(input.language) ? input.language : 'en';
        const level = ['quick','standard','detailed'].includes(input.level) ? input.level : 'standard';
        const match = String(input.match || 'live stream').slice(0, 100);
        if (!Array.isArray(input.segments) || input.segments.length > 120) { json(res, 400, { error:'Valid transcript segments are required.' }); return true; }
        const segments = input.segments.filter(s => s && typeof s.text === 'string' && typeof s.at === 'string')
          .map(s => ({ at: s.at.slice(0, 30), text: s.text.slice(0, 1500) }));
        if (!segments.length) { json(res, 400, { error:'No stream audio has been transcribed in this window yet.' }); return true; }
        const languageName = { en:'English', hi:'natural Hindi in Devanagari', hinglish:'natural conversational Hinglish in Roman letters' }[language];
        const lengthRule = { quick:'one concise sentence', standard:'up to three concise bullet points', detailed:'up to seven concise bullet points' }[level];
        const result = await groqRequest('/chat/completions', {
          method:'POST',
          headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
          body:JSON.stringify({
            model:RECAP_MODEL,
            temperature:0.2,
            max_completion_tokens:350,
            messages:[
              { role:'system', content:`You write sports catch-ups from a captured broadcast transcript. Write ${lengthRule} in ${languageName}. Use only explicit information in the supplied transcript. Never invent a score, player, team, time, or event. If the audio is unclear, say so. Never claim to know what the viewer watched. The transcript is unverified speech recognition, so avoid certainty about ambiguous words. Output only the recap text, without a heading.` },
              { role:'user', content:JSON.stringify({ match, transcript:segments }) }
            ]
          })
        }, fetchImpl);
        const recap = result.choices?.[0]?.message?.content;
        if (typeof recap !== 'string' || !recap.trim()) throw Object.assign(new Error('Empty Groq response.'), { status:502 });
        json(res, 200, { recap:recap.trim(), language, source:'captured audio transcript', segmentsUsed:segments.length });
        return true;
      }
      if (pathname === '/api/stream/analyze' && req.method === 'POST') {
        if (!String(req.headers['content-type'] || '').startsWith('application/json')) { json(res, 415, { error:'Send JSON.' }); return true; }
        const input = await readJsonBody(req, MAX_JSON_BYTES);
        const transcript = String(input.transcript || '').trim().slice(0, 10000);
        const match = String(input.match || 'live stream').slice(0, 100);
        const at = String(input.at || new Date().toISOString()).slice(0, 30);
        if (!transcript) { json(res, 400, { error:'A transcript is required.' }); return true; }
        const result = await groqRequest('/chat/completions', {
          method:'POST',
          headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
          body:JSON.stringify({
            model:RECAP_MODEL,
            temperature:0,
            max_completion_tokens:450,
            messages:[
              { role:'system', content:'You are a live sports audio analysis agent. Extract up to three important match moments explicitly stated in the transcript. A moment needs an exact short evidence quote copied from the transcript. Never infer a score, player, time, or action that is not spoken. Ignore ads, filler, and speculation. Return only a JSON object of the form {"moments":[{"title":"short event label","detail":"one sentence","evidence":"exact transcript quote"}]}. Return {"moments":[]} if no clear moment is spoken.' },
              { role:'user', content:JSON.stringify({ match, transcript }) }
            ]
          })
        }, fetchImpl);
        const raw = result.choices?.[0]?.message?.content;
        if (typeof raw !== 'string') throw Object.assign(new Error('Empty analysis response.'), { status:502 });
        let parsed;
        try { parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()); }
        catch { throw Object.assign(new Error('Invalid analysis response.'), { status:502 }); }
        const moments = Array.isArray(parsed.moments) ? parsed.moments.slice(0,3)
          .filter(item => item && typeof item.title === 'string' && typeof item.detail === 'string' && typeof item.evidence === 'string' && transcript.includes(item.evidence))
          .map(item => ({ at, title:item.title.slice(0,90), detail:item.detail.slice(0,250), evidence:item.evidence.slice(0,250) })) : [];
        json(res, 200, { moments, source:'captured audio transcript' });
        return true;
      }
      json(res, 404, { error:'API route not found.' });
    } catch (error) {
      const status = error.status || (error instanceof SyntaxError ? 400 : 502);
      json(res, status, { error:status===502 ? 'The stream request could not be completed. Please try again.' : error.message });
    }
    return true;
  };
}
