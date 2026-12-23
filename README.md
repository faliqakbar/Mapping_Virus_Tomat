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

- Semua GH memakai metode Manual Zoom Mapping. Bawaan: GH SIM-02 (522 polybag, 1.044 tanaman, 12 baris). Tambah GH dari beranda atau Pengaturan → GH: nama, blok (+ Tambah blok; tiap blok punya nama, jumlah baris, polybag per baris dan sisi polybag 001), pintu (sisi atas/bawah/kiri/kanan/tidak ada, posisi bisa digeser atau diseret di pratinjau), jumlah baris, dan polybag per baris (bisa berbeda tiap baris), dengan pratinjau peta. Untuk GH khusus: Susunan blok "Bertumpuk" menaruh blok atas-bawah (blok pertama di atas) dan "Berdampingan" menaruhnya kiri-kanan; nama blok bisa disembunyikan (hapus centang "Tampilkan nama blok"); Judul peta (opsional) tampil sebagai pita hijau di atas peta laporan PNG. Setiap polybag berisi 2 tanaman (A dan B); B1, B2, … berarti Baris 1, Baris 2, …. Baris dan polybag bisa ditambah kapan saja (tombol − / + atau ketik jumlahnya); catatan lama tetap di tempatnya karena ID tanaman memakai baris, nomor polybag dan A/B. Tanaman baru masuk target pengamatan berjalan. Mengurangi hanya bisa untuk baris atau polybag yang belum punya catatan. GH bisa dihapus selama masih ada GH lain. Tiap GH punya pengamatan dan catatan sendiri; pilih GH di atas halaman Scouting dan Laporan. Denah relatif. Aplikasi dimulai kosong: Pengamatan 1 bertanggal hari pertama dibuka, tanpa data demo. Saat versi ini pertama dibuka, semua data lama di browser (pengamatan, log, draf, pengaturan penyakit) dihapus satu kali.
- Pilih periode untuk melihat laporan. Scouting membuka pengamatan terakhir. Tombol ⋮ di kanan atas berisi pengamatan baru, unduh CSV dan hapus semua data (mulai lagi dari Pengamatan 1). Tanaman yang tidak ditandai dihitung sehat; petugas hanya menandai tanaman bergejala, eradikasi atau kosong. Form menampilkan daftar penyakit langsung; menyimpan tanpa centang mengembalikan tanaman menjadi sehat (catatannya dihapus). Daftar bawaan berisi 14 penyakit kebun dan Lainnya. Nama dan warna penyakit diatur di Pengaturan → Penyakit, tersimpan per browser dan tidak ikut terhapus oleh Hapus semua data. Setiap pengamatan diberi nama P1, P2, …. Laporan menampilkan peta format RStudio (bisa diunduh PNG), rekap perkembangan penyakit P1 sampai pengamatan yang dipilih (jumlah, persentase dari seluruh tanaman dan perubahan dari pengamatan sebelumnya; bisa diunduh PNG, maksimal 6 pengamatan per blok tabel), serta perubahan per penyakit dari pengamatan sebelumnya. Tombol ⛶ di peta membuka peta layar penuh, ✕ untuk keluar. Urungkan tersedia 6 detik setelah menyimpan. Pengamatan baru mengunci pengamatan berjalan dan membawa semua hasilnya: tanpa gejala dan bergejala ikut sebagai "terbawa" (bisa diubah; tersimpan ulang berarti diperbarui di pengamatan ini), eradikasi dan kosong terkunci di luar target. Scouting menampilkan jumlah tanaman yang diperbarui di pengamatan berjalan; CSV kolom terbawa_pengamatan_lalu = ya untuk hasil yang belum diperbarui. Eradikasi dan kosong tidak masuk pembagi insidensi. Pembaginya hanya tanaman hidup yang telah diperiksa. Perbandingan kategori memakai pasangan hidup yang telah diperiksa. Kumulatif menghitung ID unik dari hasil akhir setiap pengamatan.
- data.js menyimpan konfigurasi, identitas siklus dan generasi, geometri dan perhitungan. app.js mengelola pengamatan, laporan, koreksi bertimestamp dan penyimpanan. map.js menangani koordinat dan gestur. layout.js berisi pengaturan penyakit serta daftar, form tambah/ubah dan hapus GH.
- Data per browser, perangkat dan alamat. Menghapus data situs akan menghapus catatan. Hindari membuka beberapa tab untuk mengedit. Tidak ada sinkronisasi, autentikasi, foto, PWA atau backend. CSV berisi satu baris per tanaman per pengamatan (UTF-8, pemisah koma). Log JSON maksimal 2.000 aksi terakhir di perangkat, termasuk ID lokasi dan waktu. Log tidak ikut terhapus oleh Hapus semua data. Jangan gunakan data pribadi.
- Batas per GH: 200 baris, 500 polybag per baris, 20.000 tanaman.

## Pengujian

Buka test.html langsung dari folder. Periksa judul tab PASS atau FAIL. Uji memakai kunci penyimpanan test- terpisah dan membuat data uji sendiri. mobile-test.html memakai bingkai 360 px, tambahkan #manual untuk 430 px. Uji sintetis memeriksa awal yang kosong, penyimpanan, isolasi, koordinat, geser, zoom, perhitungan, laporan, hapus data, serta tambah, ubah, pakai dan hapus GH. Pengujian sentuh fisik tetap diperlukan.

Pilih navigasi produksi setelah uji lapangan. Tahap lanjutan meliputi persetujuan versi layout, kontrol akses, sinkronisasi, pencadangan dan pemisahan dugaan dari konfirmasi laboratorium.
- Impor data CSV (Pengaturan → GH → Impor data CSV): pilih semua file CSV satu GH sekaligus. Dikenali dua format: rekap lebar (blok, baris, no_polybag, tanaman_1_mingguN, tanaman_2_mingguN, … seperti GH27) dan master per minggu (GH, Baris, Nomor_Polybag, Sisi_Kiri, Sisi_Kanan; nomor minggu dari nama file seperti GH9_Master_Minggu_2.csv). GH dibuat otomatis dari nama file/kolom GH (bila namanya sudah ada, pengamatannya diganti). Tiap minggu menjadi satu pengamatan berlabel "Minggu N"; tanaman 1/sisi kiri = A, tanaman 2/sisi kanan = B. Penyakit yang belum ada di daftar ditambahkan. Eradikasi tanpa nama penyakit memakai penyakit minggu sebelumnya.
- Sinkron cloud (Firebase Firestore, project petak-monitor): semua HP yang membuka link melihat data yang sama. Login anonim otomatis; aturan keamanan ada di firestore.rules (ditempel di Firebase Console → Firestore → Rules). localStorage tetap menjadi salinan di HP dan Firestore menyimpan antrean saat offline. Perubahan dikirim per tanaman, jadi dua orang yang mengisi tanaman berbeda tidak saling menimpa. Saat pertama tersambung, data HP digabung ke cloud (GH yang belum ada diunggah; GH yang sudah ada memakai data cloud kecuali cloud belum punya catatan). Status di pojok kanan atas: Tersinkron / Menyinkron / Offline. ?cloud=off mematikan sinkron.
- Impor juga mengenali: baris berakhiran huruf (1a/1A = baris 1 Blok A), kolom Minggu, file tanpa nomor minggu (dianggap Minggu 1), polybag 1 tanaman (Jumlah_Tanaman/Tanaman_Per_Polybag = 1: tanaman A = Status_Tanaman_Tunggal atau Sisi_Kiri, B = kosong), dan format satu status per polybag (blok, baris, no_polybag, status, kategori seperti GH1; 1 posisi per polybag, Tidak tercatat = sehat). Nomor pengamatan hasil impor = nomor minggu (Minggu 2 = P2). Dua blok dengan jumlah baris sama tetapi panjang sangat berbeda disusun bertumpuk.
- Di layar konfirmasi impor, tiap data bisa diarahkan ke GH yang sudah ada (nama tanpa spasi yang sama dipilih otomatis, misalnya GH1 → GH 1). Pintu, urutan blok, sisi polybag 001, susunan dan judul tetap dari GH itu; jumlah polybag per baris mengikuti CSV.
