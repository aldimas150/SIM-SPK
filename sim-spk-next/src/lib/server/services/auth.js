import bcrypt from 'bcryptjs';
import { findAdministratorByEmail } from '../repositories/users.js';

export async function verifyAdministrator(email, password) {
  const user = await findAdministratorByEmail(email);
  if (!user) return null;
  const storedHash = String(user.password || '').replace(/^\$2y\$/, '$2b$');
  if (!await bcrypt.compare(String(password || ''), storedHash)) return null;
  return { id: user.id, name: user.name, email: user.email, role: 'admin' };
}
