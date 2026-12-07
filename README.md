# SIM-SPK Full Stack JavaScript
React 19 + Vite, Node.js 22, Express, MySQL, SheetJS. Tidak membutuhkan Apache atau PHP. Frontend menggunakan markup, CSS, ikon, grafik Chart.js dan skrip interaksi dari empat view PHP Native asli, dengan template JavaScript yang dirender melalui React. Tidak menggunakan runtime PHP. Bootstrap, font dan Chart.js tetap memakai CDN seperti sumber.

## Instalasi Windows / Laragon
1. Ekstrak ke C:\laragon\www\SIM-SPK-JS. Buka folder di VS Code. Pastikan `node -v` dan `npm -v` tersedia (Node 22 LTS).
2. Jalankan MySQL di Laragon. Apache tidak diperlukan. Backup database lama sebelum mengimpor SQL. Untuk instalasi baru, buka HeidiSQL, jalankan seluruh `database/monitoring_spk.sql`. Skema ini menggunakan database monitoring_spk. Database lama dengan skema berbeda harus dimigrasikan terlebih dahulu; skrip tidak mengubah struktur tabel lama.
3. Terminal PowerShell:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   npm install
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Salin hasil acak ke SESSION_SECRET di .env. Sesuaikan DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME. Jangan bagikan .env. SheetJS diunduh dari CDN resmi; koneksi internet diperlukan.
4. `npm run admin` — masukkan email/username, nama, password minimal 8 karakter (terlihat di terminal). Jika username sudah ada, gunakan akun lama; tidak menimpa password. Tidak ada akun default otomatis untuk keamanan.
5. `npm test` lalu `npm run dev` (backend port 3000). Biarkan terminal berjalan. Store sesi membuat tabel sessions otomatis; user database perlu izin CREATE.
6. Terminal kedua dari root project:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
7. Buka http://localhost:5173. Login Admin, unggah Header dan Analisa (.xlsx/.xls). Pilih periode di dashboard, cek detail, PIC, export CSV.
8. Build lokal: di frontend `npm run build`, kemudian di backend `npm start`; buka http://127.0.0.1:3000. Backend hanya bind localhost. Jangan expose ke internet tanpa HTTPS, secure cookies, rate limiting dan audit keamanan.

## Aturan yang dipertahankan
Sheet pertama, judul baris pertama, pencocokan kode SPK tanpa membedakan kapital, periode dari tanggal Analisa terbaru, upsert per periode (baris lama tidak dihapus saat import ulang), status selain Close dianggap Open, transaksi rollback bila nomor Analisa tidak cocok. Dashboard menghitung durasi Close sebagai jumlah maksimum tiga tahap workflow; <=2, 3–7, >7 hari. Durasi pecahan antara 2 dan 3 tidak masuk kategori, sesuai sumber. Open dihitung dalam periode aktif, total mencakup seluruh baris import; Close = total - Open. Export memakai kolom klasifikasi dari Excel seperti sumber, dashboard menghitung ulang dari workflow. Minggu ditandai seperti sumber. PIC bukan akun pengguna; kolom mandor_name adalah data Excel, bukan role. PIC yang dihapus tetap dihitung pada total keseluruhan. Summary/detail/export publik sesuai sumber; ubah PUBLIC_SUMMARY=false untuk mewajibkan login. Remember me menggunakan sesi persisten 30 hari, bukan token PHP. File unggahan diproses di memori, tidak disimpan. File contoh Header.xlsx dan Analisa.xlsx dari ZIP asli disertakan agar tombol unduh contoh berfungsi. File ini dapat diakses sebagai aset statis; jangan publikasikan bila mengandung data internal.

## Validasi dan batasan
`node --check` seluruh backend dan tiga unit test metrics berhasil. Empat template diuji render dengan data sintetis (admin dan pengunjung). Dependency, build React, MySQL, login, import aktual, serta perbandingan output dengan workbook asli belum diuji. Kesamaan visual piksel belum diverifikasi di browser. SheetJS memakai nilai cache formula Excel; simpan ulang workbook di Excel bila cache kosong. Tanggal numerik diasumsikan kalender Excel 1900; tanggal teks ambigu perlu diuji. File besar dapat membutuhkan RAM tinggi. Uji di database terpisah: import pasangan Excel asli, bandingkan total, Open, Close, persentase, klasifikasi, matriks, export; ulangi import, uji rollback pasangan salah, edit kode PIC, hapus import, dan akses tanpa login. Jangan gunakan sebagai produksi sebelum pengujian selesai.
