import { db, q } from './db.js';
import bcrypt from 'bcryptjs';
import readline from 'node:readline/promises';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

try {
    const email = await rl.question('Email/username: ');
    const name = await rl.question('Nama: ');
    const password = await rl.question('Password: ');

    if (!email.trim() || !name.trim() || password.length < 8) {
        throw new Error(
            'Isi semua kolom, password minimal 8 karakter'
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await q(
        `INSERT INTO users (name, email, password, role)
         VALUES (?, ?, ?, 'admin')
         ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            password = VALUES(password),
            role = 'admin'`,
        [name.trim(), email.trim(), hashedPassword]
    );

    console.log('Akun Administrator berhasil disimpan.');

} catch (error) {
    console.error('Error:', error.message);
} finally {
    rl.close();
    await db.end();
}