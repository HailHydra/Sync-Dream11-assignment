import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApi } from './api.mjs';

async function withServer(api, run) {
  const server=createServer((req,res)=>api(req,res,new URL(req.url,'http://localhost').pathname));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try { await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise(resolve=>server.close(resolve)); }
}

test('server reports when a Groq key is missing', async()=>{
  await withServer(createApi({getKey:()=>''}), async base=>{
    const status=await fetch(`${base}/api/status`);
    assert.deepEqual(await status.json(),{groqConfigured:false});
    const recap=await fetch(`${base}/api/stream/recap`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    assert.equal(recap.status,503);
  });
});

test('captured WebM audio reaches the Groq transcription endpoint', async()=>{
  let called=false;
  const api=createApi({getKey:()=> 'test-key',fetchImpl:async(url,options)=>{
    called=true;
    assert.equal(url,'https://api.groq.com/openai/v1/audio/transcriptions');
    assert.equal(options.body.get('model'),'whisper-large-v3-turbo');
    assert.equal(options.body.get('file').name,'clip.webm');
    return new Response(JSON.stringify({text:'City scored at 72 minutes.'}),{status:200});
  }});
  await withServer(api,async base=>{
    const form=new FormData();
    form.append('file',new Blob(['audio bytes'],{type:'audio/webm'}),'clip.webm');
    const response=await fetch(`${base}/api/stream/transcribe`,{method:'POST',body:form});
    assert.equal(response.status,200);
    assert.equal((await response.json()).text,'City scored at 72 minutes.');
  });
  assert.equal(called,true);
});

test('recap uses supplied transcript and requested language', async()=>{
  const api=createApi({getKey:()=> 'test-key',fetchImpl:async(url,options)=>{
    assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
    const body=JSON.parse(options.body);
    assert.equal(body.model,'openai/gpt-oss-120b');
    assert.match(body.messages[0].content,/Never invent a score/);
    assert.match(body.messages[0].content,/Hinglish/);
    assert.match(body.messages[1].content,/City scored at 72 minutes/);
    return new Response(JSON.stringify({choices:[{message:{content:'City ne 72nd minute mein goal kiya.'}}]}),{status:200});
  }});
  await withServer(api,async base=>{
    const response=await fetch(`${base}/api/stream/recap`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({match:'City vs Arsenal',language:'hinglish',level:'quick',segments:[{at:new Date().toISOString(),text:'City scored at 72 minutes.'}]})});
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.recap,'City ne 72nd minute mein goal kiya.');
    assert.equal(data.source,'captured audio transcript');
  });
});

test('live analysis keeps only moments with exact transcript evidence', async()=>{
  const api=createApi({getKey:()=> 'test-key',fetchImpl:async(url,options)=>{
    assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
    const body=JSON.parse(options.body);
    assert.match(body.messages[0].content,/exact short evidence quote/);
    return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({moments:[
      {title:'Goal',detail:'City scored.',evidence:'City scored at 72 minutes'},
      {title:'Penalty',detail:'A penalty happened.',evidence:'penalty awarded'}
    ]})}}]}),{status:200});
  }});
  await withServer(api,async base=>{
    const response=await fetch(`${base}/api/stream/analyze`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({match:'City vs Arsenal',at:'2026-12-05T12:00:00.000Z',transcript:'City scored at 72 minutes.'})});
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.moments.length,1);
    assert.equal(data.moments[0].title,'Goal');
    assert.equal(data.moments[0].evidence,'City scored at 72 minutes');
  });
});
