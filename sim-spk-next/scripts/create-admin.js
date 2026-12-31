import { db, q } from '../src/lib/server/db.js';
import bcrypt from 'bcryptjs';
import readline from 'node:readline/promises';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

try {
  const email = await rl.question('Email/username: ');
  const name = await rl.question('Nama: ');
  const password = await rl.question('Password: ');
  if (!email.trim() || !name.trim() || password.length < 8) {
    throw new Error('Isi semua kolom, password minimal 8 karakter');
  }
  const hashedPassword = await bcrypt.hash(password, 12);
  await q(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name,password=EXCLUDED.password,role='admin'`,
    [name.trim(), email.trim(), hashedPassword],
  );
  console.log('Akun Administrator berhasil disimpan.');
} catch (error) {
  console.error('Error:', error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await db.end();
}
