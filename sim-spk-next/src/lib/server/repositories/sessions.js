import { q } from '../db.js';

export async function findSession(id) {
  const [row] = await q('SELECT expires,data FROM sessions WHERE session_id=$1 LIMIT 1', [id]);
  return row || null;
}

export function deleteSession(id) {
  return q('DELETE FROM sessions WHERE session_id=$1', [id]);
}

export function saveSession(id, expires, data) {
  return q(
    'INSERT INTO sessions(session_id,expires,data) VALUES($1,$2,$3) ON CONFLICT (session_id) DO UPDATE SET expires=EXCLUDED.expires,data=EXCLUDED.data',
    [id, expires, data],
  );
}
