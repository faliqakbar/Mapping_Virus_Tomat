# Petak — scouting penyakit tomat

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

- Semua GH memakai metode Manual Zoom Mapping. Bawaan: GH SIM-02 (522 polybag, 1.044 tanaman, 12 baris). Tambah GH dari beranda atau Pengaturan → GH: nama, jumlah baris, dan polybag per baris (bisa berbeda tiap baris), dengan pratinjau peta. Setiap polybag berisi 2 tanaman (A dan B); B1, B2, … berarti Baris 1, Baris 2, …. Baris dan polybag bisa ditambah kapan saja (tombol − / + atau ketik jumlahnya); catatan lama tetap di tempatnya karena ID tanaman memakai baris, nomor polybag dan A/B. Tanaman baru masuk target sesi berjalan. Mengurangi hanya bisa untuk baris atau polybag yang belum punya catatan. GH bisa dihapus selama masih ada GH lain. Tiap GH punya sesi dan catatan sendiri; pilih GH di atas halaman Scouting dan Laporan. Denah relatif. Aplikasi dimulai kosong: Sesi 1 bertanggal hari pertama dibuka, tanpa data demo. Saat versi ini pertama dibuka, semua data lama di browser (sesi, log, draf, pengaturan penyakit) dihapus satu kali.
- Pilih periode untuk melihat laporan. Scouting membuka sesi terakhir. Tombol ⋮ di kanan atas berisi sesi baru, unduh CSV dan hapus semua data (mulai lagi dari Sesi 1). Form menampilkan daftar penyakit langsung: tanpa centang berarti tanpa gejala, dan baru tercatat setelah Simpan. Daftar bawaan berisi 14 penyakit kebun dan Lainnya. Nama dan warna penyakit diatur di Pengaturan → Penyakit, tersimpan per browser dan tidak ikut terhapus oleh Hapus semua data. Laporan menampilkan peta format RStudio (bisa diunduh PNG) dan perubahan per penyakit dari periode sebelumnya. Tombol ⛶ di peta membuka peta layar penuh, ✕ untuk keluar. Catat cepat (mati setiap aplikasi dibuka) membuat satu ketukan pada tanaman yang belum diperiksa langsung tersimpan tanpa gejala. Urungkan tersedia 6 detik setelah menyimpan. Sesi baru mengunci sesi berjalan dan membawa semua hasilnya: tanpa gejala dan bergejala ikut sebagai "terbawa" (bisa diubah; tersimpan ulang berarti diperbarui di sesi ini), eradikasi dan kosong terkunci di luar target. Scouting menampilkan jumlah tanaman yang diperbarui di sesi berjalan; CSV kolom terbawa_sesi_lalu = ya untuk hasil yang belum diperbarui. Eradikasi dan kosong tidak masuk pembagi insidensi. Pembaginya hanya tanaman hidup yang telah diperiksa. Perbandingan kategori memakai pasangan hidup yang telah diperiksa. Kumulatif menghitung ID unik dari hasil akhir setiap sesi.
- data.js menyimpan konfigurasi, identitas siklus dan generasi, geometri dan perhitungan. app.js mengelola sesi, laporan, koreksi bertimestamp dan penyimpanan. map.js menangani koordinat dan gestur. layout.js berisi pengaturan penyakit serta daftar, form tambah/ubah dan hapus GH.
- Data per browser, perangkat dan alamat. Menghapus data situs akan menghapus catatan. Hindari membuka beberapa tab untuk mengedit. Tidak ada sinkronisasi, autentikasi, foto, PWA atau backend. CSV berisi satu baris per tanaman per sesi (UTF-8, pemisah koma). Log JSON maksimal 2.000 aksi terakhir di perangkat, termasuk ID lokasi dan waktu. Log tidak ikut terhapus oleh Hapus semua data. Jangan gunakan data pribadi.
- Batas per GH: 200 baris, 500 polybag per baris, 20.000 tanaman.

## Pengujian

Buka test.html langsung dari folder. Periksa judul tab PASS atau FAIL. Uji memakai kunci penyimpanan test- terpisah dan membuat data uji sendiri. mobile-test.html memakai bingkai 360 px, tambahkan #manual untuk 430 px. Uji sintetis memeriksa awal yang kosong, penyimpanan, isolasi, koordinat, geser, zoom, perhitungan, laporan, hapus data, serta tambah, ubah, pakai dan hapus GH. Pengujian sentuh fisik tetap diperlukan.

Pilih navigasi produksi setelah uji lapangan. Tahap lanjutan meliputi persetujuan versi layout, kontrol akses, sinkronisasi, pencadangan dan pemisahan dugaan dari konfirmasi laboratorium.
