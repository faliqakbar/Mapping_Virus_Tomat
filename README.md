# Petak — simulasi scouting tomat

Buka index.html langsung di Edge atau Chrome untuk mencoba. Untuk penyimpanan yang konsisten, gunakan alamat HTTP lokal yang sama setiap kali. Tidak ada instalasi paket, build, lint atau kompilasi TypeScript. Aplikasi menggunakan JavaScript, Canvas dan localStorage.

## Windows

Di PowerShell dari folder proyek jalankan

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\serve.ps1
```

Buka http://127.0.0.1:8080/ . Tekan Ctrl+C untuk berhenti.

Untuk HP di Wi-Fi privat yang sama, jalankan ipconfig dan cari alamat IPv4 Wi-Fi laptop. Ganti IP contoh berikut dengan IP laptop.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\serve.ps1 -Address 192.168.1.25
```

Buka http://192.168.1.25:8080/ di HP. Jika Windows meminta izin jaringan, pilih jaringan privat saja. Gunakan jaringan tepercaya yang mengizinkan koneksi antarperangkat. Server demo hanya melayani enam berkas aplikasi, tanpa login atau TLS. Jangan publikasikan ke internet. Hentikan setelah uji.

## Data dan batasan

- Dua GH, masing-masing 522 polybag, 1.044 tanaman dan 12 baris. Denah relatif. Dari pintu menghadap belakang, A kiri dan B kanan. Minggu 1 (7 Desember 2026) terkunci, Minggu 2 (14 Desember) bisa diubah sampai sesi berikutnya dibuat. Semua data sintetis.
- Pilih periode untuk melihat laporan. Scouting membuka sesi terakhir. Tombol ⋮ di kanan atas berisi sesi baru, unduh CSV dan reset demo per GH. Form menampilkan daftar penyakit langsung: tanpa centang berarti tanpa gejala, dan baru tercatat setelah Simpan. Daftar bawaan berisi 14 penyakit kebun dan Lainnya; empat nama lama dinonaktifkan agar catatan lama tetap terbaca. Nama dan warna penyakit diatur di Pengaturan → Penyakit, tersimpan per browser dan tidak ikut terhapus oleh reset demo. Laporan menampilkan peta format RStudio (bisa diunduh PNG) dan perubahan per penyakit dari periode sebelumnya. Tombol ⛶ di peta SIM-02 membuka peta layar penuh, ✕ untuk keluar. Catat cepat (mati setiap aplikasi dibuka) membuat satu ketukan pada tanaman yang belum diperiksa langsung tersimpan tanpa gejala; matikan saat membandingkan form pencatatan kedua metode. Urungkan tersedia 6 detik setelah menyimpan. Sesi baru mengunci sesi berjalan. Posisi eradikasi dan kosong lama tetap tercatat di luar target. Status baru tersebut menyelesaikan target tetapi tidak masuk pembagi insidensi. Pembaginya hanya tanaman hidup yang telah diperiksa. Perbandingan kategori memakai pasangan hidup yang telah diperiksa. Kumulatif menghitung ID unik dari hasil akhir setiap sesi.
- data.js menyimpan konfigurasi, identitas siklus dan generasi, geometri, seed dan perhitungan. app.js mengelola sesi, laporan, koreksi bertimestamp dan penyimpanan. map.js menangani koordinat dan gestur. layout.js menyimpan draf parameter tanpa mengaktifkannya. Orientasi draf berupa keterangan, preview selalu menempatkan pintu di bawah.
- Data per browser, perangkat dan alamat. Menghapus data situs akan menghapus catatan. Hindari membuka beberapa tab untuk mengedit. Tidak ada sinkronisasi, autentikasi, foto, PWA atau backend. CSV berisi satu baris per tanaman per sesi untuk GH yang dipilih (UTF-8, pemisah koma). Log JSON maksimal 2.000 aksi terakhir di perangkat, termasuk ID lokasi dan waktu. Log terpisah dari reset GH. Jangan gunakan data pribadi.
- Draf mendukung 1–4 tanaman per polybag dan hingga 20.000 titik. Belum ada editor bebas atau perubahan layout aktif.

## Pengujian

Buka test.html langsung dari folder. Periksa judul tab PASS atau FAIL. Uji memakai kunci penyimpanan test- terpisah. mobile-test.html memakai bingkai 360 px, tambahkan #manual untuk 430 px. Uji sintetis memeriksa ukuran, seed, penyimpanan ulang dari localStorage, isolasi, koordinat, geser, zoom, perhitungan dan draf. Pengujian sentuh fisik tetap diperlukan.

Ulangi urutan berikut di kedua GH setelah reset demo per GH. Ganti urutan GH untuk pegawai berikutnya.

1. Catat Suspek virus di R03/P012/A. Pastikan B tetap sama.
2. Di R09/P035/B pilih Suspek Botrytis dan Gejala layu. Pastikan hanya satu tanaman dihitung.
3. Catat eradikasi R12/P030/A beserta tanggal dan alasan.
4. Koreksi catatan pertama. Coba batal dan periksa progres. Coba penandaan massal pada SIM-01.
5. Bandingkan laporan Minggu 1 dan 2, termasuk filter. Pastikan yang belum diperiksa tetap abu muda.
6. Muat ulang dan periksa semua catatan serta isolasi antar-GH. Buat sesi baru dan cek posisi eradikasi.
7. Uji pinch, pan, ketukan dekat batas A/B dan penyimpanan berulang di SIM-02. Posisi dan zoom harus bertahan setelah simpan.
8. Unduh log. Ukur waktu pencarian hingga simpan, total waktu, salah pilih, jumlah navigasi, tugas benar, kendala dan skor kemudahan 1–5. Catat awal tugas secara terpisah. Belum ada hasil usability lapangan.

Pilih navigasi produksi setelah uji lapangan. Tahap lanjutan meliputi persetujuan versi layout, kontrol akses, sinkronisasi, pencadangan dan pemisahan dugaan dari konfirmasi laboratorium.
