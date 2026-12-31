# Update SIM-SPK dari Windows

Simpan semua file dahulu. Klik dua kali UPDATE-VPS.bat dari folder sim-spk-next.
Tombol ini langsung mengirim perubahan yang diizinkan ke GitHub main dan memperbarui
produksi. Gunakan hanya jika semua perubahan siap tayang. Pastikan tidak ada kredensial
dalam kode atau aset. Filter nama dan pola rahasia tidak menjamin semua rahasia terdeteksi.

Untuk tes tanpa commit, push maupun akses VPS, jalankan dari PowerShell di folder ini.

    .\UPDATE-VPS.bat --check

## Akses SSH

Secara default masukkan password VPS di konsol saat diminta. Password tidak disimpan.
Koneksi mengharuskan host key VPS yang sudah dikenal Windows. Jangan abaikan peringatan
perubahan host key. GitHub tetap menggunakan kredensial Git laptop.

Opsional, jalankan SETUP-SSH.bat sekali dengan password root. Ini membuat kunci Ed25519
tanpa passphrase di %USERPROFILE%\.ssh\sim_spk_deploy. Jaga akses akun Windows.
Di VPS kunci ini hanya dapat meminta deploy commit terbaru main lewat
/root/sim-spk-deploy.py. Shell interaktif dan forwarding dilarang untuk kunci ini.
Jalankan setup ulang jika scripts/deploy-vps.py diubah.
Untuk mencabut akses, hapus hanya baris dengan komentar sim-spk-deploy di
/root/.ssh/authorized_keys dan hapus file sim_spk_deploy.installed pada laptop.

## Cakupan dan pemulihan

- Hanya untuk update aplikasi biasa. Perubahan database, konfigurasi environment,
  file staged dan jenis file di luar daftar izin menghentikan proses.
- Setelah tes dan build lokal, commit dikirim ke main. Jika SSH atau build VPS gagal,
  commit tetap ada di GitHub. Setelah memperbaiki penyebabnya, klik tombol lagi.
- Repo /var/www/sim-spk-pg adalah sumber Git. Versi produksi berikutnya berjalan dari
  /var/www/sim-spk-releases dengan konfigurasi dari folder aktif. Jangan gunakan
  cara lama git pull dan build langsung di folder aktif.
- Build baru diuji via loopback port 3302. Saat restart port 3301 ada jeda singkat.
  Jangan menutup konsol. Jika pemeriksaan produksi gagal, skrip mencoba memulihkan
  konfigurasi service sebelumnya. Ini tidak membatalkan push atau perubahan data.
- Setelah sukses, cek domain lewat browser dan coba login. Pemeriksaan otomatis
  hanya menguji Portal dan API Summary publik dengan data yang sudah tersedia.
- Folder rilis lama dan build gagal dipertahankan, termasuk salinan .env.local.
  Pantau ruang disk secara berkala. Pertahankan folder aktif dan cadangan sebelumnya.

Perintah pemeriksaan di VPS

    systemctl show sim-spk-next -p WorkingDirectory -p ActiveState
    journalctl -u sim-spk-next -n 30 --no-pager
    df -h /var/www
