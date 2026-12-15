import { q } from '../db.js';

export async function findAdministratorByEmail(email) {
  const [user] = await q("SELECT * FROM users WHERE email=? AND role='admin'", [String(email || '').trim()]);
  return user || null;
}
