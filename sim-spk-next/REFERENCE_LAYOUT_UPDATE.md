# Dashboard SIM-SPK — Tampilan Acuan Laptop, PC, dan Tablet

**Acuan:** tangkapan layar dashboard berukuran lebar 1649 piksel.

## Perubahan

- Semua desktop/laptop/tablet dengan viewport browser **minimal 768 CSS piksel** menggunakan satu layout dashboard yang sama dengan lebar rancangan virtual **1649 piksel**, kemudian **diperkecil/diperbesar proporsional** untuk mengisi lebar browser.
- Lima kartu KPI tetap **satu baris**, filter tetap **satu baris**, matriks tanggal **1–31 tetap lengkap** dan seluruh panel (termasuk grafik) menjaga susunan desktop. Tidak mengubah palet, ikon, sumber data, database, fungsi filter, atau aksi klik.
- HP yang sempit (**di bawah 768 CSS piksel**) tetap memakai mode mobile dari patch sebelumnya.
- Memperbaiki posisi tooltip grafik agar tetap mengikuti pointer saat tampilan diperkecil/diperbesar.

**Perhatian:** Untuk mempertahankan tampilan desktop yang **sama persis susunannya** di tablet, font dan tombol ikut mengecil proporsional. Secara fisik (milimeter/piksel), ukurannya tidak mungkin sekaligus identik di tablet kecil dan PC besar. Perubahan skala ini adalah kompromi yang mempertahankan komposisi lengkap tanpa menghilangkan kolom tabel.

## File yang diperbarui

- `src/components/layout/LegacyClient.jsx`
- `src/components/summary/summary-charts.js`
- `public/assets/css/reference-desktop-scale.css` **(baru)**
- `public/assets/css/responsive-layout.css` **(dari patch sebelumnya; disertakan ulang)**

## Cara pemasangan

1. Cadangkan proyek saat ini.
2. Ekstrak berkas ZIP **patch** ke `C:\laragon\www\SIM-SPK-NEXTJS` dan pilih *replace* untuk file yang sama.
3. Tidak perlu menyentuh database, `.env.local`, atau API.
4. Jalankan `npm run dev` dan muat ulang menggunakan **Ctrl+Shift+R**.
5. Uji pada ukuran jendela 1920, 1649, 1366, 1280, 1024, 820, dan 768 piksel. Periksa tombol, filter, menu dan tooltip grafik.

## Batas verifikasi

Tampilan representatif HTML/CSS diuji dengan Chromium headless, **bukan** terhadap situs live dan database produksi. Integrasi final tetap perlu diuji di laptop/tablet setelah patch dipasang.
