import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRoomsApi } from './rooms.mjs';

async function withRooms(run) {
  const handle = createRoomsApi();
  const server = createServer((req, res) => handle(req, res, new URL(req.url, 'http://localhost').pathname));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await run(`http://127.0.0.1:${server.address().port}`); }
  finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}

async function post(base, path, value) {
  const response = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
  return { status: response.status, data: await response.json() };
}

function auth(person) { return { participantId: person.participantId, token: person.token }; }

test('friends can join one match room and share messages', async () => {
  await withRooms(async base => {
    const created = await post(base, '/api/rooms', { fixtureId: 'fixture-1', name: 'Asha' });
    assert.equal(created.status, 201);
    const id = created.data.room.id;
    const wrongMatch = await post(base, `/api/rooms/${id}/join`, { fixtureId: 'fixture-2', name: 'Dev' });
    assert.equal(wrongMatch.status, 409);
    const joined = await post(base, `/api/rooms/${id}/join`, { fixtureId: 'fixture-1', name: 'Dev' });
    assert.equal(joined.status, 200);
    assert.equal(joined.data.room.participants.length, 2);
    const denied = await post(base, `/api/rooms/${id}/messages`, { kind: 'chat', text: 'Hello' });
    assert.equal(denied.status, 403);
    const sent = await post(base, `/api/rooms/${id}/messages`, { ...auth(created.data), kind: 'chat', text: 'What did I miss?' });
    assert.equal(sent.status, 201);
    assert.equal(sent.data.event.by, 'Asha');
    const room = await fetch(`${base}/api/rooms/${id}`).then(response => response.json());
    assert.equal(room.room.events[0].text, 'What did I miss?');
    const left = await post(base, `/api/rooms/${id}/leave`, auth(joined.data));
    assert.equal(left.status, 200);
    assert.equal((await fetch(`${base}/api/rooms/${id}`).then(response => response.json())).room.participants.length, 1);
  });
});

test('live events deliver room state, chat and voice signals', async () => {
  await withRooms(async base => {
    const a = (await post(base, '/api/rooms', { fixtureId: 'fixture-3', name: 'Asha' })).data;
    const b = (await post(base, `/api/rooms/${a.room.id}/join`, { fixtureId: 'fixture-3', name: 'Dev' })).data;
    const controller = new AbortController();
    const url = `${base}/api/rooms/${a.room.id}/events?participantId=${b.participantId}&token=${b.token}`;
    const response = await fetch(url, { signal: controller.signal });
    assert.equal(response.status, 200);
    const reader = response.body.getReader();
    let buffer = '';
    async function nextEvent(type) {
      const deadline = Date.now() + 2500;
      while (Date.now() < deadline) {
        const match = buffer.match(/(?:^|\n)data: (.*)\n\n/);
        if (match) {
          buffer = buffer.slice(match.index + match[0].length);
          const event = JSON.parse(match[1]);
          if (event.type === type) return event;
          continue;
        }
        const result = await Promise.race([
          reader.read(),
          new Promise((_, reject) => setTimeout(() => reject(new Error(`Timed out waiting for ${type}`)), Math.max(1, deadline - Date.now()))),
        ]);
        if (result.done) throw new Error('Event stream closed early');
        buffer += new TextDecoder().decode(result.value);
      }
      throw new Error(`Timed out waiting for ${type}`);
    }
    try {
      assert.equal((await nextEvent('state')).room.participants.length, 2);
      await post(base, `/api/rooms/${a.room.id}/messages`, { ...auth(a), kind: 'chat', text: 'Join me' });
      assert.equal((await nextEvent('event')).event.text, 'Join me');
      const signal = await post(base, `/api/rooms/${a.room.id}/signal`, { ...auth(a), to: b.participantId, kind: 'offer', data: { type: 'offer', sdp: 'demo' } });
      assert.equal(signal.status, 200);
      assert.equal((await nextEvent('signal')).from, a.participantId);
    } finally { controller.abort(); await reader.cancel().catch(() => undefined); }
  });
});
