# Arah desain: Arus

Membaca ini sebagai: portofolio desainer UI/UX dan web developer untuk perekrut
dan klien, bergaya grafit yang tenang dengan data hidup.

Dial: ENERGY 3 / RHYTHM 3 / MOTION 3

Prinsip: sedikit yang dibaca, banyak yang bisa dicoba. Gerak hanya ada kalau
menunjukkan data, menjawab tindakan pengunjung, atau menyambung satu bagian ke
bagian berikutnya.

Sudut pandang: pengunjung umum. Halaman dimulai dari kebutuhan mereka. Proyek
tidak menjadi tema bagian lain.

## Warna (Grafit)

| Token | Nilai | Kontras di latar | Dipakai untuk |
|---|---|---|---|
| `--latar` | `#17191C` | | Latar, teks di bidang terang |
| `--teks` | `#F2F4F5` | 15,96 | Teks, tombol utama, bagian Sertifikat |
| `--redup` | `#9AA3AB` | 6,88 | Teks pendukung |
| `--aksen` | `#9BD8FF` | 11,46 | Bidang Bantuan, pilihan aktif, sebagian partikel |

Turunan aksen: `#35566B` untuk keadaan disorot, `#5F8AA6` untuk batang data.
Setiap bagian punya latar gelap sendiri lewat atribut `data-suasana`, dan latar
halaman berpindah warna saat bagian itu melewati tengah layar.

## Huruf

Gantari, satu keluarga untuk semuanya. Alasan: dirancang di Indonesia, tegas di
ukuran besar, dan jelas di ukuran kecil. Judul 650 dengan jarak huruf rapat.

## Bagian

| Bagian | Ciri khas | Gerak, dan alasannya |
|---|---|---|
| Awal | Satu kalimat dan dua tombol di tengah | Partikel mengikuti angin Mataram, berkumpul di tombol yang disorot, dan terdorong saat ditekan |
| Kenal | Kartu nama tegak: foto dua warna yang kecil di kiri atas dan sejajar dengan nama, segel guilloche, tulisan mikro, dan tanda tangan asli | Partikel layar pertama berkumpul membentuk kartu; tanda tangan tertulis saat kartu diperbesar |
| Bantuan | Satu kolom tulis yang langsung menuju WhatsApp, di atas relief arus | Bidang biru lahir dari bentuk kolom itu, reliefnya mengalir pelan, terdorong kursor, dan beriak saat ditekan, lalu bidangnya mengecil lagi |
| Karya | Satu proyek satu layar, hanya yang punya website | Gulungan berubah arah ke samping; cahaya ruangan berasal dari gambar proyeknya; garis di bawah menunjukkan posisi |
| Pantau | Situs yang tayang dan sudah punya screenshot | Titik berlari sesuai waktu jawab tiap situs |
| Jejak | Jalan yang ditempuh menembus angka tahun | Menggulir berarti berjalan maju; tiang setinggi kontribusi GitHub tumbuh dan menyala saat didekati, debu memanjang mengikuti kecepatan |
| Tools | Kalimat berjalan dengan logo sekecil huruf | Kata menyala mengikuti gulungan; menyorot satu nama meredupkan yang lain dan memunculkan kegunaannya di tempat |
| Setahun menulis kode | Bidang titik yang menjadi latar bagian itu sendiri, melewati batas atas dan bawahnya | Gelombang cahaya melintas dari Januari ke Desember, titik menanggapi kursor, riak keluar dari hari yang dipilih |
| Sertifikat | Satu-satunya lembar terang | Selembar kertas membesar menjadi meja, lalu mengecil menjadi piringan |
| Musik | Satu piringan dalam cahaya sampul lagunya, tanpa lengan jarum | Artis, lagu, album, dan genre yang ditekan naik ke piringan; garis di sekelilingnya mengikuti suara atau menjadi jam 24 jam |
| Tanya | Dinding pertanyaan yang bisa ditekan | Pertanyaan menjadi gelembung; inti jawaban paling besar, lalu penjelasan, kode, dan sumbernya terpisah |
| Kontak | Langit Mataram menurut jam sebenarnya | Warna menyebar dari ikon tombol; ikon salin berubah menjadi centang |

## Tekstur

Semua tekstur berasal dari satu bentuk, yaitu garis arus: relief `arus.webp` di
bidang Bantuan, Sertifikat, dan Kontak, garis kontur di kartu, dan butir halus
`butir.webp` di seluruh halaman. Alasannya supaya bagian terasa dari satu bahan,
bukan ditempel di atas latar.

Relief di Bantuan dan layar masuk hidup lewat `Arus` (`src/components/situs/arus.tsx`).
Bingkai pertamanya sama dengan `arus.webp` karena rumusnya sama, jadi geraknya
tidak mengubah tampilan. Ia digambar pada 60% ukuran layar, menurunkan mutunya
sendiri di perangkat lambat, dan berhenti saat tidak terlihat atau pengunjung
diam. Gambar webp tetap dipakai tanpa WebGL2 atau saat gerak dikurangi.

## Halaman pemilik

| Layar | Ciri khas | Gerak, dan alasannya |
|---|---|---|
| Masuk | Bidang biru satu layar, satu kolom sandi, garis tanda tangan | Tanda tangan menjadi status: tertulis saat diperiksa, terhapus kalau salah, selesai kalau benar. Tiap ketikan membuat riak kecil |
| Panel | Bidang biru yang sama menjadi kartu menu, isi di bidang gelap | Birunya mengecil dari layar masuk menjadi menu. Reliefnya diam selama bekerja dan beriak saat ada yang tersimpan |

- Bilah simpan menjadi biru hanya saat ada perubahan, merah muda saat gagal. Ctrl+S juga menyimpan.
- Pilihan tampil memakai kotak centang, bukan saklar, karena baru berlaku setelah disimpan.
- Di layar sempit menunya tertutup di satu tombol berisi nama bagian yang sedang dibuka.

## Aturan

- Tanpa navbar. Halaman dibaca berurutan, dan tautan lewati tersedia untuk keyboard.
- Partikel hanya di layar pertama. Nama lengkap tidak pernah dibuat dari partikel.
- Tanpa efek lapisan dan tanpa galeri.
- Istilah yang umum dibaca dalam bahasa Inggris tidak diterjemahkan: freelance, browser, website, case study, screenshot, tools.
- Cahaya dan latar suatu bagian boleh merembes ke bagian sebelahnya. Jangan memotongnya dengan garis lurus.
- Karya tanpa website dan situs tanpa screenshot tidak ditampilkan.
- Garis bawah hanya untuk tautan di tengah kalimat. Sosial media memakai ikon.
- Ikon tools setinggi huruf kecil dan tidak diberi latar putih. Penjelasannya muncul di tempat, tidak di panel terpisah.
- Perpindahan antarbagian memakai animasi CSS yang digerakkan gulungan. Peramban yang belum mendukung tetap mendapat halaman utuh tanpa perpindahan itu.
- Tanpa layar pemuat. Teks harus terbaca sebelum JavaScript selesai dimuat.
- Tidak ada tombol jeda. Gerak yang berjalan sendiri melambat dan berhenti sebelum lima detik sejak gerakan terakhir pengunjung (`tenaga()` di `toko.ts`), sesuai WCAG 2.2.2. Animasi baru yang berjalan sendiri wajib memakainya. Saat perangkat meminta gerak dikurangi, semuanya diam dan Jejak menjadi daftar biasa.
- Angka selalu dari sumber nyata. Waktu jawab tidak disebut persentase uptime karena pemeriksaannya hanya terjadi saat ada pengunjung.
- Data yang gagal dimuat dikatakan gagal.
- Isi halaman datang dari `/admin`. Desain harus tetap rapi untuk jumlah isi berapa pun.
- Bagian kosong tidak ditampilkan sebagai bingkai kosong ke pengunjung.
