import { createApi } from '../scripts/api.mjs';
import { createRoomsApi } from '../scripts/rooms.mjs';

const handleRooms = createRoomsApi();
const handleApi = createApi();

export default async function handler(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const pathname = decodeURIComponent(url.searchParams.get('__path') || url.pathname);
  if (await handleRooms(req, res, pathname)) return;
  if (await handleApi(req, res, pathname)) return;
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'API route not found.' }));
}
