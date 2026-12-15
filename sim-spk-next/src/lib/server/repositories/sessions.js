import { q } from '../db.js';

export async function findSession(id) {
  const [row] = await q('SELECT expires,data FROM sessions WHERE session_id=? LIMIT 1', [id]);
  return row || null;
}

export function deleteSession(id) {
  return q('DELETE FROM sessions WHERE session_id=?', [id]);
}

export function saveSession(id, expires, data) {
  return q(
    'INSERT INTO sessions(session_id,expires,data) VALUES(?,?,?) ON DUPLICATE KEY UPDATE expires=VALUES(expires),data=VALUES(data)',
    [id, expires, data],
  );
}
