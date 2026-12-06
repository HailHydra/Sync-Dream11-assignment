import { randomBytes } from 'node:crypto';

const MAX_ROOM_MEMBERS = 8;
const MAX_ROOMS = 100;
const MAX_EVENTS = 100;
const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
const REACTIONS = new Set(['🔥', '🙌', '😱', '👏', '❤️']);

function reply(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function bodyJson(req, maxBytes = 16000) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw Object.assign(new Error('Send JSON.'), { status: 415 });
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); }
    catch { throw Object.assign(new Error('Invalid JSON.'), { status: 400 }); }
  }
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Invalid JSON.'), { status: 400 }); }
}

function safeName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').slice(0, 32) || 'Fan';
}

function publicRoom(room) {
  return {
    id: room.id,
    fixtureId: room.fixtureId,
    participants: [...room.members.values()].map(({ id, name, active, voice }) => ({ id, name, active, voice })),
    events: room.events,
  };
}

function send(res, value) {
  if (!res.destroyed) res.write(`data: ${JSON.stringify(value)}\n\n`);
}

function broadcast(room, value) {
  for (const member of room.members.values()) for (const res of member.connections) send(res, value);
}

function broadcastState(room) { broadcast(room, { type: 'state', room: publicRoom(room) }); }

export function createRoomsApi() {
  const rooms = new Map();
  const cleanup = () => {
    const now = Date.now();
    for (const [id, room] of rooms) if (now - room.createdAt > ROOM_TTL_MS && [...room.members.values()].every(member => !member.active)) rooms.delete(id);
  };
  function memberFor(room, id, token) {
    const member = room.members.get(String(id || ''));
    return member && member.token === token ? member : null;
  }
  function addMember(room, name) {
    const id = randomBytes(8).toString('hex');
    const token = randomBytes(24).toString('base64url');
    const member = { id, token, name: safeName(name), active: false, voice: false, connections: new Set(), lastSent: 0 };
    room.members.set(id, member);
    return member;
  }
  return async function handleRooms(req, res, pathname) {
    if (!pathname.startsWith('/api/rooms')) return false;
    cleanup();
    try {
      if (pathname === '/api/rooms' && req.method === 'POST') {
        if (rooms.size >= MAX_ROOMS) { reply(res, 503, { error: 'Room limit reached. Try again later.' }); return true; }
        const input = await bodyJson(req, 2000);
        const fixtureId = String(input.fixtureId || '');
        if (!/^fixture-\d{1,3}$/.test(fixtureId)) { reply(res, 400, { error: 'Choose a match first.' }); return true; }
        let id;
        do { id = randomBytes(4).toString('hex').toUpperCase(); } while (rooms.has(id));
        const room = { id, fixtureId, createdAt: Date.now(), members: new Map(), events: [] };
        rooms.set(id, room);
        const member = addMember(room, input.name);
        reply(res, 201, { room: publicRoom(room), participantId: member.id, token: member.token });
        return true;
      }
      const match = pathname.match(/^\/api\/rooms\/([A-F0-9]{8})(?:\/(join|events|messages|voice|signal|leave))?$/);
      if (!match) { reply(res, 404, { error: 'Room route not found.' }); return true; }
      const room = rooms.get(match[1]);
      if (!room) { reply(res, 404, { error: 'Room not found or expired.' }); return true; }
      const action = match[2] || '';
      if (!action && req.method === 'GET') { reply(res, 200, { room: publicRoom(room) }); return true; }
      if (action === 'join' && req.method === 'POST') {
        if (room.members.size >= MAX_ROOM_MEMBERS) { reply(res, 409, { error: 'This room is full.' }); return true; }
        const input = await bodyJson(req, 2000);
        if (input.fixtureId !== room.fixtureId) { reply(res, 409, { error: 'This room is for a different match. Use its invite link.' }); return true; }
        const member = addMember(room, input.name);
        broadcastState(room);
        reply(res, 200, { room: publicRoom(room), participantId: member.id, token: member.token });
        return true;
      }
      if (action === 'events' && req.method === 'GET') {
        const url = new URL(req.url, 'http://localhost');
        const member = memberFor(room, url.searchParams.get('participantId'), url.searchParams.get('token'));
        if (!member) { reply(res, 403, { error: 'Join the room first.' }); return true; }
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' });
        member.connections.add(res);
        member.active = true;
        send(res, { type: 'state', room: publicRoom(room) });
        broadcastState(room);
        const heartbeat = setInterval(() => { if (!res.destroyed) res.write(': ping\n\n'); }, 20000);
        res.on('close', () => {
          clearInterval(heartbeat);
          member.connections.delete(res);
          if (!member.connections.size) { member.active = false; member.voice = false; broadcastState(room); }
        });
        return true;
      }
      if (['messages', 'voice', 'signal', 'leave'].includes(action) && req.method === 'POST') {
        const input = await bodyJson(req);
        const member = memberFor(room, input.participantId, input.token);
        if (!member) { reply(res, 403, { error: 'Join the room first.' }); return true; }
        if (action === 'messages') {
          const kind = String(input.kind || 'chat');
          const text = String(input.text || '').trim();
          if (!['chat', 'reaction', 'moment'].includes(kind) || !text || text.length > (kind === 'moment' ? 300 : 240) || (kind === 'reaction' && !REACTIONS.has(text))) {
            reply(res, 400, { error: 'Invalid room message.' }); return true;
          }
          const now = Date.now();
          if (now - member.lastSent < 250) { reply(res, 429, { error: 'Please slow down.' }); return true; }
          member.lastSent = now;
          const event = { id: randomBytes(6).toString('hex'), kind, text, by: member.name, participantId: member.id, at: new Date(now).toISOString() };
          room.events.push(event);
          if (room.events.length > MAX_EVENTS) room.events.shift();
          broadcast(room, { type: 'event', event });
          reply(res, 201, { event });
          return true;
        }
        if (action === 'voice') {
          member.voice = Boolean(input.enabled);
          broadcastState(room);
          reply(res, 200, { voice: member.voice });
          return true;
        }
        if (action === 'signal') {
          const target = room.members.get(String(input.to || ''));
          if (!target || !target.active || !['offer', 'answer', 'ice'].includes(input.kind) || JSON.stringify(input.data || {}).length > 12000) {
            reply(res, 400, { error: 'Invalid voice signal.' }); return true;
          }
          for (const connection of target.connections) send(connection, { type: 'signal', from: member.id, kind: input.kind, data: input.data });
          reply(res, 200, { delivered: true });
          return true;
        }
        for (const connection of member.connections) connection.end();
        room.members.delete(member.id);
        broadcastState(room);
        reply(res, 200, { left: true });
        return true;
      }
      reply(res, 405, { error: 'Method not allowed.' });
    } catch (error) {
      reply(res, error.status || 500, { error: error.status ? error.message : 'Room request failed.' });
    }
    return true;
  };
}
