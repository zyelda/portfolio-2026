# DESIGN.md

Source of truth untuk arah desain portofolio Aditias Zulmatoriq.
Baca file ini sebelum menyentuh UI. `antislop.md` adalah filter, file ini adalah arahnya.

Status: disetujui untuk implementasi.
Bahasa: Indonesia (tanpa toggle bahasa di v1).
Tema: kertas terang saja, tanpa dark mode.
Gaya: vintage surreal collage / risograph print.
Dial: **ENERGY 3 / RHYTHM 3 / MOTION 3**.
Library gerak: `motion` (motiondivision), diimpor dari `motion/react`.

---

# Dials

Nilai dial mengikat seluruh halaman, dari hero sampai footer.
Setiap penyimpangan harus punya alasan tertulis di Decision Log.

## ENERGY: 3

Halaman harus menyapa dalam 3 detik pertama: satu nama besar, satu lanskap, satu aksi.
Energi datang dari skala, kontras tinta, dan komposisi asimetris, bukan dari jumlah elemen.

Artinya:
- Satu titik fokus per layar. Di hero, titik fokusnya nama.
- Kontras ukuran ekstrem: display `clamp(2.9rem, 7.4vw, 6.2rem)` berdampingan dengan label 11px.
- Warna dipakai tebal pada bidang besar (matahari, gunung, pita bagian), tidak tersebar di banyak elemen kecil.

Pelanggaran:
- Semua elemen berukuran sedang dan seragam.
- Dekorasi kecil bertebaran untuk terlihat ramai.
- Warna aksen muncul di lebih dari 3 tempat dalam satu layar.

## RHYTHM: 3

Setiap bagian punya komposisi berbeda, dan jarak antar bagian dipakai sebagai struktur, bukan sisa ruang.
Whitespace adalah bahan bangunan utama: ia memisahkan kelompok, menandai awal bagian, dan memberi mata tempat berhenti.

Artinya:
- Ritme jarak tiga tingkat: `--space-section` (antar bagian), `--space-block` (antar blok di dalam bagian), `--space-item` (antar baris daftar).
- Hero asimetris 7/5 dengan nama menimpa horizon.
- Tentang memakai kolom baca 7 kolom dan marginalia 4 kolom, dipisahkan satu kolom kosong.
- Karya memakai spread editorial dengan offset vertikal dan jarak antar plat minimal 112px.
- Kredensial memakai baris katalog dengan padding baris 40px, bukan kartu.
- Buku tamu memakai dinding tempelan di kanan dan formulir pendek di kiri.
- Kontak memakai komposisi surat 7/4 dengan email besar di kiri dan jalur lain di kanan.
- Jarak antar bagian tidak seragam dan tidak pernah di bawah 112px di desktop.

Pelanggaran:
- Judul tengah + subjudul + grid kartu identik di lebih dari satu bagian.
- Semua bagian memakai padding yang sama tanpa alasan komposisi.
- Daftar proyek atau sertifikat yang barisnya berjarak kurang dari 32px.
- Variasi antar bagian hanya warna latar.

## MOTION: 3

Gerak dipakai untuk menjelaskan ruang: lanskap punya kedalaman, kertas punya berat, menu punya urutan baca.
Tidak ada scroll-jacking, tidak ada animasi masuk untuk setiap elemen, tidak ada gerak yang berjalan terus.

Artinya:
- Parallax ringan hanya di lanskap hero: matahari, awan, dan tiga lapis gunung bergerak dengan kecepatan berbeda saat hero di-scroll.
- Satu elemen fokus per bagian boleh "diletakkan" seperti kertas: translateY 14px ke 0, tanpa fade.
- Hover plat proyek menggeser kertas 3px dan menukar halftone dari `--sun` ke `--clay`.
- Menu mobile adalah koreografi: tirai kertas turun, item indeks masuk berurutan, garis plat tumbuh.
- Tombol turun 2px saat ditekan, bayangan mengecil. Tanpa scale, tanpa bounce.
- Semua durasi 120-420ms, easing `cubic-bezier(0.2, 0.8, 0.2, 1)` atau `steps(2)` untuk efek cetak.
- `prefers-reduced-motion` mematikan parallax, stagger, dan transform. Konten langsung tampil.

Pelanggaran:
- Fade-up di semua elemen.
- Scale, bounce, float, marquee, kursor kustom, blur saat scroll.
- Parallax pada teks atau pada seluruh halaman.
- Animasi otomatis yang berulang tanpa interaksi.
- Gerak yang bertentangan dengan `prefers-reduced-motion`.

---

# Brand & Identity

## Positioning

Software engineer dengan sentuhan kreativitas visual dan fungsionalitas tinggi.
Bukan "digital architect", bukan "tech enthusiast", bukan "ninja".

## Personality

Arketipe: **The Field Naturalist who ships.**
Orang yang mendaki, mencatat, membangun, lalu menunjukkan hasilnya.

| Sifat | Artinya | Batas |
|---|---|---|
| Hangat | Bahasa manusia, menyapa tanpa jualan | Tidak ramah berlebihan, tanpa emoji |
| Presisi | Angka, versi, tanggal, nama alat yang benar | Tidak kaku seperti dokumentasi API |
| Jenaka kering | Satu komentar jujur di tempat tak terduga | Bukan sarkasme, bukan meme |
| Berakar | Mataram, Lombok, pendakian, CTF | Bukan eksotis-turis |

Metafora hanya di label, cap, dan nomor plat. Setiap kalimat yang harus dipahami recruiter ditulis polos.

## Target audience

1. Recruiter dan HR: butuh tahu peran, stack, dan bukti kerja dalam 30 detik.
2. Tech Lead dan Engineering Manager: butuh sinyal kualitas teknis, bukan slogan.
3. Calon klien freelance: butuh tahu cara menghubungi dan apa yang bisa dikerjakan.

Konsekuensi:
- Bukti di atas klaim. Kode, tautan, tanggal, dan hasil nyata.
- Tidak ada statistik tanpa sumber, tidak ada testimoni karangan.
- Kontak selalu maksimal dua klik dari mana pun.

## Naming

Hapus nama "Neural Architect", "Neural V1", "Neural Validator", "Neural Oracle".
Identitas memakai nama orang dan sistem plat cetak. Tidak ada nama brand fiktif.

## Tone of voice

- Orang pertama, "saya". Bukan "kami", bukan "tim".
- Kalimat aktif, sentence case, tanpa tanda seru.
- Spesifik: sebut alat, versi, dan batasan.
- Satu lelucon kering per halaman, tidak lebih.
- Jujur soal apa yang belum selesai atau sedang dipelajari.

Kata yang dilarang: solusi digital, transformasi digital, inovatif, passionate, seamless, powerful, revolutionary, next generation, cutting edge, effortless, ultimate, immersive, elevate, crafting, unleash.
Frasa yang dilarang: "building digital experiences", "turning ideas into reality", "code with passion".

---

# Visual Identity

## Palette

Sistem 4 tinta, seperti risograph. Sky dan sage adalah tint dari denim dan pine, bukan tinta baru.

| Token | Hex | Peran | Aturan pakai | Kontras di kertas |
|---|---|---|---|---|
| `--paper` | `#F4ECDC` | Kertas dasar | Latar utama seluruh halaman | acuan |
| `--paper-warm` | `#FBF4E6` | Lembar kedua | Plat, dialog, panel catatan | acuan |
| `--ink` | `#17324D` | Denim, tinta teks | Semua teks utama, garis, garis tabel | 12.0:1 |
| `--ink-70` | `#3A5068` | Denim pudar | Teks sekunder, caption, metadata | 7.6:1 |
| `--sun` | `#E9813A` | Oranye matahari | Grafik, isian besar, hover tombol. Tidak untuk teks kecil | 2.7:1 (gagal teks) |
| `--pine` | `#2F5D46` | Hijau pinus | Label bagian, garis struktural, status sukses | 6.9:1 |
| `--clay` | `#B6422E` | Terakota, aksen tunggal | Cap, focus ring di kertas, garis plat, satu aksi terpenting. Tidak untuk bidang besar | 5.0:1 |
| `--sky` | `#BFD4DD` | Tint denim | Pita satu bagian | 8.5:1 dengan ink |
| `--sage` | `#A8BFA6` | Tint pine | Latar satu bagian | 6.7:1 dengan ink |

Aturan mengikat:
- Teks di atas `--sun` wajib `--ink`. Jangan pernah krem di atas oranye.
- `--sun` dan `--clay` tidak boleh bersebelahan pada ukuran teks kecil.
- Tidak ada gradient. Tidak ada gradient teks. Kedalaman datang dari tumpukan kertas.
- Warna status: sukses `--pine`, gagal `--ink` dengan garis `--clay`. Teks error tetap `--ink` agar kontras aman.
- Rasio kontras dihitung ulang setiap kali hex berubah, sebelum merge.

## Typography

Empat rupa huruf, masing-masing dengan tugas yang sempit.

| Peran | Font | Alasan | Ukuran dan setelan |
|---|---|---|---|
| Display | Fraunces (variable, `opsz` 144, `SOFT` 50, `WONK` 1) | Serif 1970-an yang lembut dan sedikit aneh, cocok dengan poster alam surealis | `clamp(2.9rem, 7.4vw, 6.2rem)`, line-height 0.95, tracking -0.025em |
| Judul bagian | Fraunces 700 | Menjaga kesatuan suara | `clamp(2.5rem, 5vw, 4rem)`, line-height 1.04, maks 16ch |
| Judul plat | Fraunces 600 | Sama, satu tingkat di bawah judul bagian | `clamp(1.6rem, 2.8vw, 2.3rem)`, line-height 1.18 |
| Lede | Libre Franklin 400 | Paragraf pembuka harus terbaca tanpa usaha | `clamp(1.125rem, 1.7vw, 1.375rem)`, line-height 1.72, maks 60ch |
| Body | Libre Franklin 400 | Grotesque warisan koran, lega di ukuran kecil, bukan Inter/Geist | 17.5px, line-height 1.8, maks 65ch |
| Surat Tentang | Fraunces 400, `opsz` 24, `SOFT` 50, `WONK` 0 | Satu-satunya blok panjang yang ditulis sebagai suara pemilik, bukan konten pindai | `clamp(17px, 1.35vw, 20px)`, line-height 1.82, tracking 0.003em, maks 64ch, drop cap 3 baris |
| Detail proyek | Libre Franklin 400 | Deskripsi repositori harus nyaman dipindai | 16.5px, line-height 1.75, maks 64ch |
| Catatan | Libre Franklin 400 | Metadata penjelas, tetap sans agar tidak seperti terminal | 14.5px, line-height 1.7 |
| Caption | Libre Franklin 500 | Keterangan gambar dan satuan | 13px, line-height 1.55 |
| Isi tempelan | Caveat 500 | Tulisan tangan yang masih terbaca di kertas terang; bukan font display dekoratif | `clamp(18px, 5vw, 21px)`, line-height 1.55, maks 280 karakter |
| Label arsip | Courier Prime 400 | Mesin tik untuk cap katalog, nomor plat, tanggal. Dosis: maksimal 2 baris per bagian | 11-12px, tracking 0.06em, uppercase |

Aturan:
- Ukuran teks terkecil di halaman adalah 11px, hanya untuk label Courier. Tidak ada 9px atau 10px.
- Uppercase hanya untuk label arsip Courier. Tidak ada "HOW IT WORKS" dengan tracking lebar.
- Tidak ada monospace untuk paragraf, tombol, atau navigasi. Mono hanya untuk label, nomor, dan status sistem.
- Angka di tabel dan metadata memakai `font-variant-numeric: tabular-nums`.
- Maksimum dua bobot Fraunces per layar.
- Font dimuat lewat `next/font/google`, di-subset latin, `display: swap`.
- Caveat hanya dipakai untuk isi pesan di dinding buku tamu. Nomor urut, tanggal, label, dan tombol tetap Courier atau Fraunces. `preload: false` supaya tidak berebut bandwidth dengan font judul.
- Baris teks panjang selalu dibatasi `max-width` dalam `ch`, tidak pernah selebar grid.

## Texture & treatment

Tekstur adalah bukti cetak, bukan hiasan. Semua lapisan dekoratif memakai `aria-hidden` dan `pointer-events: none`.

Kertas dibangun berlapis, tidak pernah satu bidang hex datar:

1. **Base wash:** `--paper` dengan dua radial-gradient krem yang sangat lembut (bukan gradient warna, hanya variasi kecerahan kertas).
2. **Fiber:** `repeating-linear-gradient` 1px vertikal/horizontal dengan opacity 2-3%, meniru serat kertas.
3. **Grain:** `feTurbulence` fractalNoise sebagai data URI SVG, opacity 5-7%, `mix-blend-mode: multiply`.
4. **Edge wear:** bayangan dalam tipis di tepi section, opacity 4%, untuk kesan lembar yang menumpuk.
5. **Halftone:** radial-gradient bertitik, pitch 8-14px, hanya di matahari, awan, dan hover plat.

Aturan:
- Grain boleh menutupi seluruh section karena opacity rendah dan `pointer-events: none`, tetapi tidak pernah di atas dialog atau teks yang sedang dibaca.
- Zona teks panjang selalu memiliki latar `--paper` atau `--paper-warm` solid di atas tekstur, agar kontras tidak turun.
- Tidak ada noise bergerak. Grain statis.
- Tidak ada gradient warna. Semua gradient hanya variasi alpha dari kertas atau tinta.

## Shadows

Bayangan kertas, bukan bayangan lampu.

- `box-shadow: 5px 5px 0 var(--ink)` untuk plat dan tombol utama di atas kertas.
- Di bagian denim, bayangan memakai `--paper`.
- Varian angkat `7px 7px 0` hanya untuk dialog.
- Blur selalu 0. Tidak ada shadow lembut, tidak ada shadow berlapis.
- Tombol kecil memakai offset 3px; semua tombol turun 2px dan bayangannya menjadi 1px saat ditekan.

## Borders & radius

- Radius 0 untuk plat, tombol, dialog, input, textarea, dan gambar.
- Garis: 1px `--ink` untuk pemisah, 2px `--ink` untuk bingkai plat, 1px `--ink` 30% untuk garis bantu.
- Tidak ada pill. Tidak ada kartu rounded.

## Imagery style

- **Lanskap kolase:** matahari halftone, gunung berlapis (pine 32%, pine 72%, ink), awan dari strip kertas sobek, garis kontur tipis.
- **Potret:** duotone denim dan krem sudah dibakar ke `public/profile-duotone.webp` (WebP, 900 px, ±55 KB), bingkai kertas 2px, sudut miring 1.5°, rasio 3:4 dengan crop atas. Tidak ada `filter: url()` di runtime.
- **Galeri:** lima bingkai polaroid 4:5, tepi kertas, sudut miring bergantian, filter retro CSS (sepia 0.16, saturasi 0.86, kontras 0.95) plus grain statis. Caption maks 80 karakter, dipotong dua baris.
- **Ornamen:** matahari, bulan, awan, kontur gunung, dan cap. Tidak menambah bentuk abstrak baru.

## Iconography

Ikon wajib digambar sendiri sebagai line-art kasar atau cap, bukan diambil dari set ikon.
Semua ikon berada di `src/components/ui/field-icons.tsx`, memakai `stroke-linecap: round` dan path yang sengaja tidak sempurna.

| Ikon | Dipakai di | Alasan |
|---|---|---|
| Amplop miring | Kontak utama | Menandai jalur email tanpa mengulang kata "email" di setiap baris |
| Gelembung bicara | WhatsApp | Membedakan kanal pesan langsung dari email |
| Cabang kode | GitHub | Menandai repositori, bukan sekadar tautan sosial |
| Kartu nama | LinkedIn | Menandai konteks profesional |
| Kompas | Basis operasi | Menghubungkan lokasi dengan tema catatan lapangan |
| Lembar terlipat | Sertifikat PDF | Menandai dokumen yang bisa dibuka, bukan gambar |
| Panah tangan | Tautan keluar | Satu-satunya arah di halaman, hanya untuk aksi keluar |
| Cap bintang | Nomor plat | Menandai bagian seperti cap katalog |

Dilarang: Lucide default, sparkle, star dekoratif, magic, lightning, diamond, robot, orb, ikon 3D, ikon bulat dengan gradient.

---

# Layout

## Container & grid

- 12 kolom, gutter 24px.
- Max width 1200px, padding luar 20px di mobile dan 32px dari 768px ke atas.
- Kolom baca tidak pernah lebih dari 66ch.
- Grid boleh asimetris: 7/5, 5/7, 8/4, dan offset 1 kolom.
- Tidak ada layout yang mengisi 12 kolom penuh untuk teks.

## Spacing

Skala 8px: 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 112, 128, 160, 192, 224.

Empat token jarak mengatur seluruh halaman:

| Token | Desktop | Mobile | Dipakai untuk |
|---|---|---|---|
| `--space-section` | `clamp(5.5rem, 11vw, 12.5rem)` (88-200px) | `clamp(5.5rem, 11vw, 12.5rem)` | Padding atas dan bawah setiap section besar |
| `--space-block` | `clamp(3rem, 6vw, 6.5rem)` (48-104px) | sama | Jarak antar blok di dalam section |
| `--space-item` | `clamp(2rem, 4vw, 3rem)` (32-48px) | sama | Jarak antar baris daftar proyek dan sertifikat |
| `--space-copy` | `clamp(1.25rem, 2vw, 1.75rem)` (20-28px) | sama | Jarak antar paragraf |

Jarak antar bagian mengikuti RHYTHM 3:

| Bagian | Padding vertikal | Latar |
|---|---|---|
| Hero | 68px top bar + 112/96 isi | Kertas berlapis + lanskap |
| Tentang | `--space-section` | `--paper` + pita `--sky` di margin |
| Karya | `--space-section` | `--ink` (satu-satunya bagian gelap) |
| Kredensial | `--space-section` | `--paper` |
| Buku tamu | `--space-section` | `--sage` |
| Kontak | `--space-section` | `--paper` |
| Footer | 64/80 | `--paper` |

Aturan:
- Section besar memakai token jarak yang sama; pemisahnya adalah perubahan latar, garis, dan komposisi kolom, bukan padding yang berbeda-beda tanpa alasan.
- Di mobile, padding section besar tidak pernah di bawah 88px. Tidak ada section yang menempel ke section lain tanpa garis atau perubahan latar.
- Jarak di dalam daftar lebih besar daripada jarak antar paragraf. Daftar adalah struktur, bukan paragraf panjang.

## Section styling

Setiap bagian memakai pola header yang sama, tetapi komposisinya berbeda:

1. Label bagian di kiri, Courier: `TENTANG`, didahului kotak 8px. Tanpa nomor plat.
2. Garis 1px `--ink` selebar penuh, dengan registration mark di ujung kanan.
3. Judul bagian Fraunces di bawahnya, rata kiri, maks 16ch.
4. Standfirst 1-2 kalimat, maks 58ch, diberi jarak 24px dari judul.
5. Isi bagian diberi jarak 48-104px dari header.

Bagian gelap (Karya) membalik warna: latar `--ink`, teks `--paper`, garis `--paper` 30%, aksen `--sun`.

Tepi robek dipakai sekali di hero: lembar kertas kiri disobek vertikal supaya lanskap muncul dari baliknya. Tidak ada tepi robek horizontal agar bagian tidak terasa seperti tumpukan template.

## Hero composition ("Horizon Stack")

Desktop:
- Kertas berlapis setinggi minimal 92vh, nama menjadi fokus.
- Lanskap mengisi 64% kanan section, dari bawah top bar sampai tumit section, bukan kotak kecil di pojok.
- Lembar kertas bertepi robek menutupi 58% kiri, sehingga teks selalu di atas bidang bersih.
- Matahari halftone oranye, pusat di 68% lebar viewport dan sekitar 48% tinggi lanskap.
- Tiga lapis gunung di bawah horizon, dengan parallax berbeda.
- Awan: dua strip kertas sobek dengan panjang berbeda, bergerak paling cepat.
- Lanskap dipecah menjadi empat lapisan HTML (matahari, awan, bukit belakang, bukit depan). Setiap lapisan hanya mengubah `transform` dan dipromosikan ke compositor; tidak ada transform pada `<g>` SVG yang memaksa lukis ulang seluruh kanvas.
- Nama tiga baris Fraunces, menempati kolom 1-7, menimpa tepi gunung.
- Blok sorot `--sun` di belakang kata kunci nama, bukan offset tinta.
- Potret duotone di kolom 8-12, menutup sebagian matahari, dengan rasio 3:4.
- Tanpa label koordinat di atas nama; nama langsung menjadi pembuka.
- Dua aksi di bawah nama, lalu satu strip instrumen dua kolom: pemutar kaset Spotify dan tabel WakaTime 7 hari terakhir. Di bawah tabel WakaTime, lima bingkai polaroid mengisi tinggi kolom kanan agar seimbang dengan kolom kiri.

Mobile:
- Lanskap menjadi strip horizon di bawah potret, dipotong, bukan diperkecil, dan dirender statis tanpa parallax.
- Potret duotone di atas strip, lebar 72% sampai maksimal 340px, sudut miring 1.5°.
- Nama memakai `--type-display` dengan pemenggalan baris eksplisit.
- Dua aksi ditumpuk dan selebar isinya, bukan melebar penuh, agar tidak bertabrakan dengan peluncur asisten.
- Strip instrumen menjadi dua blok bertumpuk dengan garis pemisah, tidak dipotong.
- Tidak ada elemen yang melewati lebar layar.

## Breakpoints

- Mobile: 0-767px.
- Tablet: 768-1023px.
- Desktop: 1024px ke atas.
- `sm` (640px) hanya dipakai untuk perubahan tipografi dan tata letak kecil, bukan untuk navigasi.
- Perilaku khusus: tepi robek hanya di hero, ilustrasi di-crop bukan di-scale, tidak ada sticky selain top bar.

## Layering

Tumpukan kertas memakai urutan tetap:
1. Kertas dasar, fiber, grain.
2. Ilustrasi lanskap.
3. Plat dan bingkai.
4. Teks.
5. Navigasi, menu mobile, dan dialog.

Tidak ada elemen dekoratif di atas teks yang dapat menangkap klik, kecuali dengan `pointer-events: none`.

---

# Components

## Navigation

- Top bar tinggi 68px, latar `--paper` solid, garis bawah 1px `--ink`. Tanpa blur, tanpa transparansi.
- Kiri sengaja kosong. Nama sudah muncul di hero dan title halaman, jadi header tidak mengulanginya sebagai wordmark. Sisi kiri tidak diisi logo atau monogram baru.
- Tengah: empat anchor, `Karya`, `Tentang`, `Buku tamu`, `Kontak`. Hanya anchor yang benar-benar ada.
- Kanan desktop tidak menampilkan tombol tambahan. `Ctrl+K` tetap membuka katalog bagian sebagai pintasan keyboard, tanpa tombol `Katalog` yang terlihat.
- Jam dan alamat email panjang dihapus dari header. Jam Mataram tampil di menu mobile, email pindah ke bagian kontak. Header yang ramai adalah kesalahan lama.
- Penanda bagian aktif: dua goresan sketsa `--clay` yang digambar berurutan dari kiri saat hover atau fokus (stroke-dashoffset 340ms, goresan kedua tertunda 70ms). Saat aktif, garis tampil penuh. Bukan pill, bukan garis lurus, bukan scale.
- Mobile: satu tombol hamburger 48x48px berlabel `Buka indeks`, membuka sheet penuh `--paper`.
- Sheet mobile memakai `role="dialog"`, `aria-modal`, `aria-label="Indeks"`, fokus terperangkap, `Escape` menutup, fokus kembali ke tombol.
- Isi sheet: empat tautan besar Fraunces, satu tautan email, dan jam Mataram. Item minimal 56px. Baris atas hanya berisi tombol tutup, tanpa label pengulang judul.
- `Ctrl+K` tetap ada sebagai pintasan katalog, bukan satu-satunya jalan navigasi.
- Tidak ada item Light/Dark/System.

## Project display

Bukan card grid. Ini spread editorial.

- Dua kolom tidak seimbang: 7/5 lalu 5/7 bergantian.
- Offset vertikal antar plat memakai `--space-block`, sehingga tepi atas tidak pernah rata.
- Jarak antar baris minimal `--space-item`, dengan garis pemisah 1px.
- Setiap plat berisi:
  - Nomor urut Courier, misal `01`.
  - Judul repo apa adanya, sentence case, Fraunces.
  - Baris metadata: bahasa, tanggal push, jumlah bintang bila ada.
  - Tanpa deskripsi repositori, baik dari API maupun hasil AI.
- Seluruh plat dibuka lewat satu tombol dengan area klik penuh, bukan `div` dengan `onClick`.
- Hover: kertas bergeser `translate(-3px, -3px)`, label detail bergaris, dan lapisan halftone `--clay` muncul dari kanan. Semua lewat `motion`.
- Detail proyek: dialog dengan judul, tech stack, tanggal pembaruan, tautan `Baca kodenya` dan `Buka situsnya` bila ada. `Escape` menutup, fokus kembali ke plat asal.
- Empty state: bila GitHub gagal, tampilkan kalimat kegagalan dan tautan `github.com/zyelda`. Tidak ada grid kosong.
- Loading state: skeleton dilarang. Bagian dirender setelah data tersedia, atau menampilkan satu baris status.
- Bintang hanya muncul bila lebih dari 0 dan selalu bersanding dengan tanggal pembaruan.

## Buttons & links

- Tombol utama: latar `--ink`, teks `--paper`, radius 0, tinggi minimum 44px, padding 12x28, bayangan 5px.
- Tombol kecil: padding 8x20, tinggi minimum 44px, bayangan 3px.
- Tombol sekunder: border 2px `--ink`, latar transparan. Hover: latar `--sun`, teks `--ink`.
- Saat ditekan: `translate(2px, 2px)`, bayangan turun ke 1px. Tanpa scale.
- Tautan teks: `--ink`, underline 2px `--clay`, `text-underline-offset: 5px`. Hover: underline menebal menjadi 3px.
- Tanpa panah di setiap tombol. Panah hanya pada tautan eksternal, satu karakter, ukuran sama dengan teks.
- Label tombol menyebut aksi nyata: "Lihat repositori terbaru", "Kirim brief lewat email", "Baca kodenya", "Buka PDF".
- Dilarang: "Get Started", "Learn More", "Explore", "Discover", "Try Now".
- Tombol tanpa tujuan nyata tidak dibuat.

## Contact section

Komposisi surat asimetris 7/4: email sebagai teks utama di kiri, jalur kontak lain di kanan.

- Judul Fraunces besar: kontak utama sebagai teks utama, bukan formulir. Email `zulmatoriq123@gmail.com` yang sudah dipakai proyek ini.
- Di bawahnya di kolom kanan: hanya WhatsApp sebagai jalur pesan langsung. GitHub, LinkedIn, dan media sosial lain tinggal di hero dan footer, tidak diulang di sini. Ikon WhatsApp tampil tanpa kotak, tanpa halftone, dan tanpa bayangan, menyatu dengan kolase.
- Tidak ada formulir di bagian ini. Buku tamu tetap punya bagiannya sendiri di atas.
- Setiap tautan punya target nyata dan membuka tab baru hanya untuk tujuan eksternal.
- Tidak ada klaim "100% aman" tanpa mekanisme yang bisa dijelaskan.

## Certificate display

- Baris katalog, bukan kartu bergambar.
- Kolom: judul, penerbit, tanggal, tautan `Buka PDF`.
- Padding baris 36-40px, dipisahkan garis 1px, bukan kotak dan bukan bayangan.
- Ikon lembar terlipat menemani aksi `Buka PDF`, dengan alasan tertulis di komponen.
- PDF dibuka di dialog berbingkai kertas, dengan tombol tutup jelas dan `Escape`.
- Bila pratinjau tidak didukung, selalu ada tautan `Buka PDF di tab baru`. Jangan menampilkan panel kosong tanpa jalan keluar.
- Metadata di `src/data/certificates.json` wajib diganti dengan judul, penerbit, dan tanggal asli sebelum rilis.

## Buku tamu

- Satu bagian, satu interaksi analog. Nama bagian mengikuti isinya, bukan template.
- Buku tamu memakai tempelan kertas, bukan kartu dan bukan dashboard.
- Catatan tamu tampil publik, maksimal 280 karakter.
- Isi tempelan memakai Caveat 500; nomor urut dan tanggal tetap Courier.
- Tempelan bisa digeser dengan `motion` drag. Teks tetap terbaca tanpa drag, karena drag hanya lapisan rasa, bukan satu-satunya jalan.
- Empat state wajib ada: memuat, kosong, gagal, dan terisi.
- Form memakai label nyata, hitungan karakter, dan status di tempat.
- Tanpa panel console palsu, tanpa glow, tanpa badge keamanan.
- Hapus "Mind Reader" dan "Neural Oracle" dari navigasi.
- Data tamu disimpan di tabel `anonymous_messages`. Hanya catatan setelah fitur rilis yang ditampilkan publik, supaya pesan lama tetap privat.
- Kotak masuk `/admin` hanya mengelola pesan yang bisa tampil publik. Tidak ada label atau filter "Lama".
- Moderasi memakai kolom `is_hidden`. Admin punya dua tab: `Publik` dan `Disembunyikan`; pesan tersembunyi bisa ditampilkan lagi. Setiap aksi hanya dianggap berhasil setelah server mengonfirmasi baris yang berubah.

## Spotify & WakaTime

- Spotify tampil sebagai pemutar musik bergaya kaset: sampul, label lagu, dua reel, dan garis posisi.
- Label status memakai kata "Musik", bukan "Kaset". Di baris reel, "Sisi A" diganti logo Spotify resmi satu tinta (14px, opasitas 70 persen) dengan teks "Spotify" yang tetap terbaca; logo tidak diberi warna merek agar menyatu dengan kertas.
- Reel hanya berputar saat lagu benar-benar diputar, sebagai penanda status. Reduced motion mematikan putaran. Reel di-`memo` supaya tidak ikut dirender saat data polling berubah.
- Urutan sumber data: Last.fm sebagai sumber utama karena gratis dan tanpa OAuth, lalu Spotify Web API sebagai cadangan. Lanyard tidak dipakai lagi.
- Status yang mungkin: sedang diputar, terakhir diputar, belum ada lagu, tidak merespons. Tidak ada angka atau judul karangan.
- Garis posisi memakai progres nyata dari Spotify dan berjalan sendiri di antara polling dua puluh detik. Ticker menulis `transform` langsung ke bilah lewat ref, bukan satu `setState` per detik yang membangun ulang seluruh daftar. Tidak ada angka waktu di bawah bilah; Last.fm tidak mengirim durasi, jadi bilahnya menjadi penanda indeterminate tanpa label durasi. `aria-valuetext` tetap diisi untuk pembaca layar.
- Di bawah pemutar, lima lagu terakhir ditampilkan sebagai baris katalog bernomor: sampul kecil, judul, artis, tanggal, dan tautan keluar. Sumbernya sama dengan lagu aktif.
- Bila riwayat kosong, tampil kalimat status, bukan lima baris contoh.
- WakaTime tampil sebagai tabel mesin tik: nomor, bahasa, porsi, persen, waktu. Porsi digores sebagai enam belas blok arsiran pensil; blok kosong hanya garis putus tipis. Persentase teks tetap angka asli.
- Tabel hanya menampilkan bahasa teratas dan total 7 hari, dengan label sumber WakaTime.

## Galeri

- Lima slot tetap, bukan koleksi bebas. Slot kosong tetap digambar supaya tinggi kolom tidak berubah saat media dimuat.
- Judul strip adalah "Mini Galeri". Jumlah slot terisi tidak ditampilkan sebagai angka visual; statusnya tetap tersedia untuk pembaca layar lewat `role="status"` dan kelas `sr-only`.
- Gambar slot dirender dengan `<img>` biasa, bukan pengoptimal Next, karena berkas sudah dikompresi ke WebP di panel admin. Pengoptimal Next mengambil ulang berkas dari Supabase dan dapat menolak host yang resolve ke alamat privat di jaringan NAT64, sehingga bingkai tampil kosong.
- Slot video berjalan sendiri tanpa kontrol: `autoPlay`, `muted`, `loop`, `playsInline`, `preload="metadata"`. Tidak ada tombol putar, tidak ada bilah progres. Video dijeda saat keluar viewport, dan saat `prefers-reduced-motion` aktif poster yang tampil.
- Setiap slot adalah polaroid: bingkai kertas 1.5px, rasio media 4:5, sudut miring bergantian antara -1.6° dan 1.5°, selotip kecil di tepi atas.
- Filter retro adalah emulasi CSS (sepia 0.16, saturasi 0.86, kontras 0.95, cast hangat) plus grain SVG statis. Tidak ada profil film asli yang diklaim.
- Deskripsi maksimal 80 karakter di database, dipotong dua baris di layar dengan `line-clamp-2` dan `title` untuk teks penuh.
- Video: poster wajib bila tersedia, `autoPlay`, `muted`, `loop`, `playsInline`, `preload="metadata"`, tanpa `controls`. Atribut muted diperlukan agar autoplay diizinkan peramban, termasuk di ponsel.
- Tata letak: dua kolom di ponsel (slot kelima melebar), tiga di tablet, lima di desktop. Tidak ada bingkai yang melewati lebar layar.

## Admin

- Login memakai Supabase Auth. Setiap permintaan tulis membawa token sesi dan diverifikasi di server sebelum kunci service role dipakai.
- Dua bagian dengan urutan galeri lebih dulu, lalu pesan. Galeri adalah pekerjaan yang paling sering dibuka, dan unggahan yang gagal terlihat langsung di hero.
- Header memakai subjudul "Galeri dan buku tamu" agar urutan itu terbaca sebelum panel pertama dimuat.
- Aksi pesan: sembunyikan, tampilkan, hapus. Hapus memakai konfirmasi dua langkah di baris yang sama.
- Aksi galeri: unggah gambar atau video, ubah deskripsi, kosongkan slot. Berkas lama dihapus setelah slot baru tersimpan.
- Kompresi di peramban: gambar menjadi WebP sisi terpanjang 1600 px, target di bawah 260 KB. Video dibatasi 12 MB dan 15 detik, poster diambil dari detik pertama.
- Pratinjau video memakai object URL berkas pilihan sendiri, diputar `autoPlay muted loop` tanpa kontrol. Setelah simpan atau kosongkan, object URL dilepas. Video yang sudah tersimpan juga dipratinjau dari `mediaUrl`, bukan dari poster.
- Berkas diperiksa dari magic bytes di server sebelum diunggah ke storage. Tipe yang diklaim klien tidak dipercaya.
- Tidak ada aksi yang mengubah tampilan sebelum server mengonfirmasi hasilnya.

## Footer

- Satu baris identitas, satu baris meta. Tanpa kolom template.
- Berisi nama, posisi, email, tautan kembali ke atas, tahun, zona waktu, sumber data, dan teknologi yang dipakai.
- Tiga logo merek asli di hero, GitHub, LinkedIn, dan Instagram, sebagai tautan teks dengan garis bawah sketsa tipis.
- Footer memuat lima merek asli, GitHub, LinkedIn, Instagram, TikTok, dan Facebook, masing-masing di dalam potongan kertas miring dengan selotip. Logo tidak digambar ulang dan tidak memakai ikon Lucide.
- Tanpa tautan ke halaman yang tidak ada dan tanpa teks colophon palsu seperti "Dicetak ulang di browser".

## Focus state

- Di kertas: outline 3px `--clay`, offset 3px.
- Di bagian denim: outline 3px `--sun`.
- Di `--sky` dan `--sage`: outline 3px `--ink`.
- `outline: none` tanpa pengganti dilarang.

---

# Motion & Interaction

Gerak berbasis JavaScript memakai `motion/react`. Transisi mikro seperti tekan tombol, garis aktif, dan status form memakai CSS. Tidak ada library animasi lain.

| Pemicu | Efek | Durasi | Implementasi | Reduced motion |
|---|---|---|---|---|
| Scroll di hero | Matahari -70px, awan -110px, gunung belakang -30px, gunung depan -10px. Satu instance di desktop; di ponsel lanskap statis | Scroll-linked | `useScroll` + `useTransform` + `motion.g` | Semua layer statis |
| Masuk viewport Tentang | Kontur bulan, awan, dan tiga lapis gunung dibuka sekali dari kiri ke kanan | 1.5s sekali | `whileInView` + clip-path | Seluruh kontur langsung tampil |
| Scroll di Riwayat | Garis clay tumbuh dari atas ke bawah lewat `scaleY` pada lapisan berisi path statis | Scroll-linked | `useScroll` + `useTransform` + transform | Garis tampil penuh |
| Bagian masuk viewport | Kertas diletakkan: translateY 14px ke 0, tanpa fade, hanya header dan satu blok fokus | 420ms | `whileInView` sekali | Langsung tampil |
| Lagu diputar | Dua reel kaset berputar pelan sebagai penanda status | 7s per putaran | `motion.svg` + `repeat: Infinity` | Reel diam |
| Hover tautan navigasi | Dua goresan pensil digambar berurutan dari kiri | 340ms + 70ms | CSS `stroke-dashoffset` | Garis langsung penuh |
| Hover plat proyek | Kertas bergeser 3px, halftone `--clay` masuk dari kanan, label detail bergaris | 180ms | `motion.div` + `motion.span` | Hanya underline dan border |
| Geser catatan tamu | Tempelan mengikuti pointer di dalam dinding lalu kembali miring saat dilepas | Drag-linked | `motion.li drag` | Drag dimatikan |
| Buka menu mobile | Tirai kertas naik 4% dan memudar, item masuk berurutan 55ms | 340ms + stagger | `AnimatePresence` | Tampil langsung |
| Tekan tombol | Turun 2px, bayangan 1px | 90ms | CSS `:active` | Perubahan warna saja |
| Buka detail | Dialog memudar masuk, tanpa scale, tanpa miring | 150ms | Radix + CSS `animate-in` | Dialog standar |
| Ganti bagian | Garis penanda aktif tumbuh dari kiri | 300ms | CSS `width` | Perubahan warna |
| Status form | Teks status berubah di tempat | 200ms | CSS | Sama |

Dilarang: fade-up di setiap elemen, bounce, float, marquee, kursor kustom, blur saat scroll, animasi otomatis yang berulang.

---

# Anti-Slop Rules

Aturan ini spesifik untuk portofolio ini. Melanggar satu poin berarti belum selesai.

## Visual yang dilarang

- Gradient biru ke ungu, biru ke cyan, ungu ke pink, dalam bentuk apa pun, termasuk gradient teks.
- Glassmorphism, backdrop blur, dan panel transparan di navigasi, kartu, atau dialog.
- Bento grid, mosaik kartu, dan grid dashboard.
- Kartu rounded, pill, dan radius di atas 2px.
- Drop shadow lembut, blur, glow, dan neon.
- Grid background, blueprint, graph paper, dot grid.
- Glow di belakang form, tombol, atau kartu.
- Badge pill di atas H1 yang mengulang isi judul.
- Badge "ONLINE", "Available", "Beta", "New" dengan titik berdenyut.
- Background gelap penuh sebagai default "karena terlihat tech".
- Marquee, ticker, dan teks berjalan.
- Ornamen acak: blob, mesh, bola 3D, sparkle.
- Ikon Lucide, sparkle, star dekoratif, magic, lightning, diamond, robot, orb.
- Terminal palsu, jendela command prompt dekoratif, dan teks hijau menyala.
- Mockup palsu dan skeleton sebagai "screenshot produk".
- Foto orang yang dihasilkan AI.

## Layout yang dilarang

- Tiga kartu identik dengan ikon, padding, dan tinggi yang sama.
- Judul tengah + subjudul + grid kartu berulang di banyak bagian.
- Semua bagian memakai padding dan komposisi yang sama.
- Variasi antar bagian hanya flip warna latar.
- "How it works" tiga langkah dengan ikon bulat dan nomor.
- Baris logo "Trusted by".
- Footer 4 kolom Product, Company, Resources, Legal.
- Navbar berisi tautan ke bagian yang tidak ada.
- Section yang hanya ada karena template, bukan karena isi.
- Daftar yang sumpek: baris di bawah 32px atau teks di bawah 14px untuk isi.

## Copy yang dilarang

- Em dash dalam teks apa pun.
- Lorem ipsum, teks placeholder yang menyamar sebagai isi final.
- Statistik tanpa sumber: "10K+ users", "99.9% uptime", "3x faster".
- Testimoni, nama, jabatan, atau avatar karangan.
- Klaim keamanan, sertifikasi, atau performa tanpa bukti.
- Kata dan frasa dalam daftar tone of voice di atas.
- CTA generik: Get Started, Learn More, Try Now, Explore, Discover.
- Angka bintang, fork, atau kontribusi tanpa tanggal dan konteks.
- Janji respons ("balas dalam 1-2 hari") bila tidak benar-benar dipegang.
- Titik dua (`:`) untuk menjelaskan isi. Tulis kalimat langsung, bukan `Label: penjelasan`.
- Label statis di atas teks seperti "Catatan lapangan", "Catatan pinggir", atau "Catatan editor". Isi langsung bicara.

## Perilaku yang dilarang

- Tombol atau tautan tanpa perilaku nyata.
- `div` dengan `onClick` untuk navigasi.
- Form tanpa label dan tanpa state.
- Data yang gagal dimuat dibiarkan kosong tanpa pesan.
- `outline: none` tanpa focus indicator pengganti.
- Animasi yang tidak menghormati `prefers-reduced-motion`.
- Toggle tema yang tidak berfungsi di kedua mode.
- Menambah tema gelap tanpa desain ulang penuh.

## Yang diizinkan dengan alasan tertulis

| Teknik | Alasan | Batas |
|---|---|---|
| Tekstur kertas berlapis | Menandai kertas cetak dan menghapus kesan bidang hex datar | Opacity total di bawah 10%, tidak di dialog |
| Halftone | Bahasa visual poster cetak, membentuk matahari, awan, dan hover | Hanya area ilustrasi dan hover plat |
| Bayangan keras | Tumpukan kertas fisik, bukan elevasi UI | Blur 0, satu arah |
| Torn edge | Memisahkan lembar kertas dari lanskap seperti sobekan fisik | Satu tepi vertikal di hero |
| Offset tinta | Umpan balik interaksi dan kesan salah register | Maksimal 3px |
| Parallax lanskap | Memberi kedalaman pada ilustrasi, bukan pada teks | Hanya di hero dan latar Tentang, maksimal 110px |
| Courier untuk label | Cap arsip dan katalog | Maksimal dua baris per bagian |
| Satu bagian gelap | Jeda ritme di tengah halaman | Hanya bagian Karya |
| Ikon gambar sendiri | Menjelaskan konteks tanpa meminjam bahasa ikon UI generik | Maksimal 8 ikon di seluruh halaman |

---

# Accessibility

- Kontras minimum 4.5:1 untuk teks normal, 3:1 untuk teks 18px ke atas dan elemen UI.
- Oranye `--sun` tidak pernah dipakai untuk teks kecil.
- Semua interaksi bisa dijangkau Tab, diaktifkan Enter atau Space, dialog ditutup Escape.
- Target sentuh minimum 44x44px, termasuk tautan di footer dan ikon kontak.
- Urutan fokus mengikuti urutan visual.
- Menu mobile dan semua dialog mengembalikan fokus ke pemicu.
- Gambar dekoratif memakai `alt=""` dan `aria-hidden`.
- Screenshot proyek memakai `alt` yang menjelaskan isi, bukan nama file.
- `prefers-reduced-motion` mematikan semua transform dan scroll-linked motion.
- Bahasa dokumen `lang="id"`.
- Tidak ada teks yang bergantung pada warna saja untuk menyampaikan status.

---

# Content Rules

- Setiap klaim berasal dari data nyata atau ditandai jelas sebagai belum tersedia.
- Proyek diambil dari GitHub API yang sudah ada (`zyelda`, 6 repo terbaru).
- Deskripsi repo tidak ditampilkan di daftar maupun detail. Daftar hanya memuat judul, bahasa, tanggal, dan tautan dari API. Tidak ada panggilan AI untuk menulis ulang deskripsi.
- Sertifikat: PDF asli ada di `public/certificates/sertifikat-1.pdf` sampai `sertifikat-4.pdf`.
- Kontak: alamat email `zulmatoriq123@gmail.com` sudah dipakai proyek ini.
- Judul form buku tamu adalah "Buku tamu", tanpa tahun. Form tidak menampilkan label "Tanpa nama" karena dinding memang anonim.
- WakaTime, Last.fm, dan Spotify adalah data nyata. Sertakan label sumber dan periode. Bila gagal, tampilkan status kosong, bukan angka palsu.
- Lima lagu terakhir hanya berasal dari respons API yang sama dengan lagu aktif. Tidak ada daftar contoh saat riwayat kosong.
- Timeline yang benar, urut dari yang paling awal: S1 Teknik Informatika Universitas Mataram, 2023 sampai sekarang, Intern di PT Abi Group Januari 2026 sampai Februari 2026 dengan detail "Membangun website fullstack company profile.", lalu PKM GFT 2026.
- Riwayat tampil sebagai jalur bergelombang, bukan daftar lurus.
- H1 memakai teks tetap "coding = slow living".
- Sub-headline memakai kalimat tetap "Saya Aditias Zulmatoriq, software engineer dari Mataram. Saya membangun aplikasi web, mulai dari database sampai tampilan, dengan fokus pada kode yang rapi, fitur yang berjalan dengan baik, dan pengalaman pengguna yang nyaman."
- Bio dibuka dengan paragraf tetap "Fokus saya ada di pengembangan web, terutama membangun aplikasi yang fungsional, rapi, dan mudah digunakan. Saya suka mengeksplorasi teknologi baru dan mencari cara untuk membuat proses pengembangan lebih efisien. Menurut saya, aplikasi yang bagus bukan cuma soal fitur yang berjalan, tetapi juga bagaimana setiap bagian saling terhubung dan memberikan pengalaman yang nyaman bagi penggunanya." lalu paragraf "Di luar coding, saya juga suka mempelajari hal-hal baru dan mencoba berbagai pendekatan dalam menyelesaikan masalah. Buat saya, menjadi developer bukan cuma soal menulis kode yang bisa berjalan, tetapi juga memahami masalah yang ingin diselesaikan dan terus mencari cara untuk membuat hasilnya lebih baik."
- Quote memakai kalimat tetap "Saya suka hal-hal yang sederhana, bekerja dengan baik, dan tidak perlu banyak penjelasan."
- Istilah teknis tidak diterjemahkan. Pakai "Tech Stack", bukan "Tumpukan".
- Lokasi: Mataram, Lombok. Koordinat 8°35'S 116°07'E.
- Tidak ada bagian yang diisi hanya untuk melengkapi template.

---

# Arsitektur & Keamanan

## Batas kepercayaan

| Lapis | Yang berjalan | Kunci yang dipakai |
|---|---|---|
| Peramban | Render, kompresi media, form | Anon key hanya untuk Supabase Auth di `/admin` |
| Route handler | Validasi, otorisasi, rate limit | Service role di server, tidak pernah dikirim ke klien |
| Supabase | Tabel, storage, policy RLS | Policy publik hanya untuk baca |

- Kunci service role tidak pernah memakai awalan `NEXT_PUBLIC_`.
- `requireAdmin` memeriksa token Supabase dan email di `ADMIN_EMAILS`, atau klaim `app_metadata.role = admin`. Daftar kosong berarti akses ditolak.
- Rute admin membalas 401 untuk token tidak valid, 403 untuk akun di luar daftar, dan 503 untuk konfigurasi server yang belum lengkap.
- `GET /api/anonymous` memakai service role bila ada, lalu anon key untuk baca. `POST` hanya memakai service role.

## Validasi input

| Input | Batas | Pembersihan |
|---|---|---|
| Pesan buku tamu | 280 karakter | NFC, buang karakter kendali, bidi, dan zero-width, rapikan spasi |
| Pesan asisten | 500 karakter | Sama, ditambah batas 10 permintaan per 10 menit |
| Deskripsi galeri | 80 karakter | Sama, dipotong di server |
| Slot galeri | bilangan bulat 1 sampai 5 | Ditolak bila di luar rentang |
| Berkas galeri | 5 MB gambar, 12 MB video | Magic bytes harus cocok dengan tipe yang diklaim |
| Badan JSON | 16 KB | `Content-Type` dan `Content-Length` diperiksa |

- Teks dirender sebagai teks React. Tidak ada `dangerouslySetInnerHTML` di seluruh `src`.
- Markdown asisten memakai `skipHtml`, daftar elemen terbatas, dan `urlTransform` yang hanya mengizinkan `http`, `https`, dan `mailto`.
- Semua route tulis menolak permintaan lintas origin lewat `Sec-Fetch-Site` dan `Origin`.

## Header keamanan

| Header | Nilai |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | kamera, mikrofon, geolokasi, pembayaran, dan USB dimatikan |
| `X-Frame-Options` | `DENY` |
| `Cross-Origin-Opener-Policy` | `same-origin` |

- `poweredByHeader` dimatikan.
- CSP belum memakai nonce karena halaman masih statis. Konsekuensinya `script-src` memuat `'unsafe-inline'`; ini batas yang dicatat, bukan klaim aman penuh.

## Residual risk

- Pembatas laju disimpan di memori satu instance. Beberapa instance serverless punya penghitung sendiri.
- Token sesi admin disimpan di peramban oleh Supabase Auth. Tidak ada cookie httpOnly.
- Policy RLS `authenticated using (true)` masih mengizinkan akun Supabase yang sah menulis langsung ke tabel. Allowlist aplikasi menutup jalur API, bukan akses langsung.
- CSP `script-src` masih memuat `'unsafe-inline'`.

## Struktur folder

- `src/app`: rute dan API. Tidak ada logika domain di sini.
- `src/app/api/admin`: route dengan guard admin.
- `src/components/sections`: bagian halaman.
- `src/components/shared`: navbar, footer, menu mobile.
- `src/components/admin`: panel galeri dan pesan.
- `src/components/ui`: primitif dan ikon.
- `src/components/motion`: pembungkus gerak.
- `src/lib`: data dan konten.
- `src/lib/server`: origin, validasi, rate limit, pembaca JSON. Hanya dipakai route handler.

---

# Implementation Notes

- Stack: Next.js 16, React 19, Tailwind CSS 4.
- Motion: `motion` (motiondivision) diimpor dari `motion/react`. `framer-motion` sudah dihapus dari dependency.
- Token warna, font, spacing, dan tekstur didefinisikan di `src/app/globals.css`. Tidak ada hardcode hex di komponen.
- Font dimuat lewat `next/font/google`: Fraunces, Libre Franklin, Courier Prime, Caveat.
- Data galeri dan moderasi melewati `src/lib/site-store.ts`. Tabel `gallery_slots` dan kolom `is_hidden` sudah dipakai; manifest `gallery.json` dan `moderation.json` di bucket privat `site-data` hanya cadangan saat tabel belum terbaca.
- Tekstur kertas hero memakai `public/paper-grain.webp` (28KB, 180px, bisa diulang). Butir dan serat dipanggang jadi satu gambar supaya hero tidak menyusun lima lapisan `background-image` dengan `blend-mode` setiap kali dilukis. Sisa halaman tetap memakai `.paper-grain` berbasis data URI.
- Tiga blok instrumen hero (Spotify, WakaTime, galeri) memuat data saat mount. Penundaan lewat IntersectionObserver sempat dicoba, tetapi tinggi panel berubah saat data masuk sehingga target anchor bergeser sampai 600px dan halaman bertambah panjang di tengah scroll. Bagian di bawah hero juga tidak memakai `content-visibility: auto` karena alasan yang sama; hasil ukur scroll tetap 60fps tanpa keduanya.
- Endpoint: `GET /api/gallery` (publik), `GET/POST/DELETE /api/admin/messages`, `GET/PUT/DELETE /api/admin/gallery`. Endpoint admin memverifikasi bearer token dan email di `ADMIN_EMAILS` sebelum memakai kunci service role.
- Dependency produksi tinggal 13. Komponen, aset, dan endpoint tanpa pemakai dihapus; `/api/stoic` ikut dihapus karena hanya melayani komponen mati.
- Unggahan dikompresi di peramban (`src/lib/media-prep.ts`) sebelum dikirim. Bucket `gallery` menyimpan berkas publik, batas 15 MB.
- `next.config.ts` memuat `images.remotePatterns` untuk host Supabase dan `i.scdn.co`, format AVIF/WebP. Potret dan sampul Spotify tetap lewat `next/image`; gambar galeri memakai `<img>` karena sudah WebP dari panel admin dan tidak boleh bergantung pada pengambilan ulang host storage.
- Ikon: `src/components/ui/field-icons.tsx`, semua path digambar manual.
- Logo teknologi: aset resmi di `public/tech/`, dipetakan lewat `src/components/ui/tech-icons.tsx`, dirender satu tinta dengan `grayscale` dan `mix-blend-multiply`.
- Logo merek sosial memakai path resmi di `src/components/ui/brand-icons.tsx`, dibingkai seperti potongan kertas.
- Favicon: `src/app/icon.tsx`, matahari halftone di atas horizon, digambar sebagai SVG di dalam `ImageResponse`.
- Primitif gerak: `src/components/motion/` (`parallax-landscape.tsx`, `growing-landscape.tsx`, `paper-reveal.tsx`).
- Menu mobile: `src/components/shared/mobile-menu.tsx`.
- Tidak ada filter CSS atau blend mode di atas teks yang sedang dibaca.
- Duotone potret dibakar sekali ke `public/profile-duotone.webp`. Tidak ada `filter: url()` pada gambar besar di dalam area scroll.
- `src/app/layout.tsx` memakai `lang="id"` dan tidak punya toggle tema.
- Anggaran performa: satu tekstur kertas 28KB di hero, tekstur lain tetap data URI kecil, font di-subset latin. Gambar galeri di bawah 260KB per slot, video di bawah 12MB. Tidak ada long task di atas 50ms saat scroll hero dan riwayat pada throttle 4x.
- Lapisan yang dianimasikan tidak memakai `mask-image`. Tepi memudar dibuat dengan lapisan gradien statis di atasnya.

---

# Decision Log

| Keputusan | Alasan satu baris |
|---|---|
| RHYTHM 3 dengan tiga token jarak | Struktur whitespace harus bisa diprediksi implementasinya, bukan sekadar niat |
| MOTION 3 hanya di lanskap, hover, dan menu | Gerak harus punya alasan ruang, bukan menghias setiap elemen |
| Kertas berlapis lima tingkat | Menghapus bidang hex datar tanpa menambah aset gambar besar |
| Header dipangkas jadi empat anchor dan satu aksi | Header lama bersaing dengan hero dan membuat layar sumpek |
| Menu mobile berupa indeks editorial | Navigasi mobile harus terasa seperti daftar isi cetakan, bukan drawer SaaS |
| Body 17.5px/1.8 dan detail proyek 16.5px/1.75 | Teks panjang harus nyaman dibaca sebelum terlihat gaya |
| Ukuran minimum 11px hanya untuk label | Label 9px sebelumnya tidak terbaca dan melanggar semangat aksesibilitas |
| Ikon digambar sendiri | Set ikon generik memutus metafora cetak dan melanggar aturan proyek |
| Parallax maksimal 110px | Cukup untuk kedalaman, tidak cukup untuk membuat pusing |
| Satu bagian gelap | Jeda ritme tanpa membangun tema gelap penuh |
| Proyek sebagai spread editorial | Menghindari grid kartu generik dan memberi ruang napas |
| Metadata proyek dari GitHub | Bukti nyata, bisa diverifikasi, tidak perlu karangan |
| Tanpa toggle tema | Identitas kertas adalah tema, dark mode akan memecah metafora |
| Body 17.5px/1.8 dan detail 16.5px/1.75 | Teks panjang harus nyaman dibaca sebelum terlihat gaya; ukuran lama terlalu rapat |
| Copy tanpa titik dua penjelas | Titik dua mengubah paragraf menjadi label dan membuat halaman terasa seperti slide |
| Buku tamu menggantikan teka-teki kata sandi | Interaksi harus meninggalkan sesuatu yang nyata, bukan permainan yang selesai lalu hilang |
| Hanya catatan baru yang tampil publik | Pesan lama di `anonymous_messages` tidak boleh tiba-tiba menjadi publik |
| Last.fm lebih dulu, Spotify sebagai cadangan | Akun gratis tetap bisa menampilkan lagu yang sedang diputar tanpa token OAuth, dan tidak bergantung pada presence Discord |
| Riwayat sebagai jalur bergelombang, bukan daftar | Jalur memberi urutan spasial yang tidak bisa dibaca dari daftar biasa |
| Foto potret dari `profile-v4.jpeg`, duotone dibakar ke WebP | Foto terbaru pemilik proyek, diambil dalam ruangan dan tetap terbaca sebagai potret, bukan stok |
| `Ctrl+K` tanpa tombol terlihat | Pintasan tetap tersedia untuk pengguna keyboard tanpa menambah elemen di header yang sudah ramai |
| Latar Tentang memakai bulan, awan, dan kontur gunung | Tiga motif ini sudah menjadi bahasa lanskap hero, jadi tidak ada bentuk abstrak baru yang perlu dijelaskan |
| Logo teknologi dari aset resmi, satu tinta | Alat langsung dikenali tanpa delapan warna merek yang memecah palet empat tinta |
| Garis bawah sosial selalu tipis | Tautan tetap terbaca sebagai tautan tanpa menunggu hover, dan menebal saat fokus atau hover |
| Buku tamu tanpa catatan lokal | Dinding hanya menampilkan baris yang benar-benar tersimpan di Supabase, sehingga tidak ada data tiruan yang bisa hilang saat reload |
| Progres Spotify nyata, Last.fm indeterminate | Spotify mengirim durasi, Last.fm tidak, jadi keduanya menampilkan keyakinan data yang berbeda tanpa angka palsu |
| Lima lagu terakhir dari API yang sama | Riwayat dan lagu aktif harus berasal dari satu sumber agar tidak ada potongan data yang tidak sinkron |
| Duotone potret dibakar ke WebP | Filter SVG pada gambar besar memaksa raster ulang tiap frame saat scroll, dan hasilnya sama saja |
| Lanskap statis di ponsel | Parallax di layar kecil lebih sering memotong frame daripada menambah makna ruang |
| Garis riwayat tumbuh lewat `scaleY` | Transform dikomposisikan, sedangkan `strokeDashoffset` menggambar ulang path panjang setiap frame |
| Caveat hanya untuk isi tempelan | Tulisan tangan menambah kehangatan pada catatan tamu, tetapi metadata harus tetap tajam dan terbaca |
| WakaTime dibagi enam belas blok | Porsi bahasa lebih jujur dibaca sebagai kotak yang bisa dihitung daripada bilah kontinu |
| Sisi kiri navbar dikosongkan | Nama sudah ada di hero; wordmark di header hanya mengulang dan membuat bar terasa seperti template portofolio |
| Surat Tentang memakai Fraunces penuh dan drop cap | Bagian ini adalah suara pemilik, bukan konten pindai, jadi serif dipakai satu kali sebagai penanda editorial |
| Kartu Open Graph digambar dari palet yang sama | Pratinjau tautan harus terasa sebagai halaman yang sama, bukan gambar stok terpisah |
| Galeri lima slot tetap | Slot adalah keputusan komposisi, jadi jumlahnya tidak boleh berubah mengikuti isi |
| Deskripsi galeri maksimal 80 karakter | Caption dua baris menjaga tinggi bingkai polaroid tetap sama di semua layar |
| Moderasi memakai `is_hidden` | Status biner lebih mudah diverifikasi daripada tiga status yang saling tumpang tindih |
| Admin tanpa tab "Lama" | Yang perlu diputuskan pemilik situs hanya tampil atau tidak, bukan umur pesan |
| Aksi admin menunggu konfirmasi baris | Tanpa `.select()`, penghapusan yang ditolak RLS terlihat seperti sukses |
| Manifest Storage sebagai cadangan | Fitur harus bisa dipakai sebelum migrasi SQL dijalankan, tanpa mengubah bentuk data di frontend |
| Grain hero dipanggang ke WebP | Lima lapisan gambar dengan blend-mode multiply membuat lukisan ulang hero mahal; satu tekstur 28KB memberi hasil yang sama |
| Lanskap dipecah empat lapisan HTML | Transform pada grup SVG melukis ulang seluruh kanvas; satu div per lapisan hanya menggeser tekstur yang sudah jadi |
| Ticker Spotify lewat ref | Satu `setState` per detik membangun ulang panel dan lima baris riwayat padahal hanya bilah yang berubah |
| Galeri memakai `<img>`, bukan `next/image` | Berkas sudah WebP 1600px; pengoptimal Next menolak host storage di jaringan NAT64 dan membuat slot tampil kosong |
| Admin galeri di atas pesan | Unggahan galeri adalah alasan utama pemilik membuka admin, dan kegagalannya terlihat langsung di hero |
| Pencacah galeri hanya `sr-only` | Angka terisi tidak menambah keputusan bagi pengunjung, tetapi statusnya tetap dibutuhkan pembaca layar |
| Video galeri autoplay senyap | Bingkai 120px tidak punya ruang untuk kontrol; `muted` membuat autoplay diizinkan, `loop` menjaga bingkai hidup, dan reduced motion menampilkan poster |
| Allowlist admin dari env | Token Supabase yang sah belum tentu milik pemilik situs, jadi email diperiksa sebelum kunci service role dipakai |
| Validasi ditulis sendiri | Tiga route hanya butuh pemeriksaan pendek; menambah library validasi akan menambah dependency tanpa manfaat sepadan |
| CSP tanpa nonce | Halaman masih statis; nonce memaksa rendering dinamis dan biayanya lebih besar daripada risiko yang ditutup |
| `/api/stoic` dihapus | Endpoint LLM tanpa rate limit itu hanya dipanggil komponen yang tidak diimpor siapa pun |
| Pratinjau video admin memakai object URL | Sebelumnya video hanya menampilkan nama berkas, sehingga admin tidak bisa memeriksa hasil pilihan |

---

# Delivery Gate

Sebelum menyatakan implementasi selesai, jawab semua dengan benar.

- Tidak ada em dash di teks yang tampil.
- Tidak ada titik dua yang dipakai untuk menjelaskan isi di teks yang tampil.
- Tidak ada gradient warna, glassmorphism, glow, atau grid background.
- Tidak ada pill, kartu rounded, atau tiga kartu identik.
- Semua teks mencapai 4.5:1, dan oranye tidak dipakai untuk teks kecil.
- Semua tautan dan tombol punya tujuan nyata.
- Semua form punya label dan empat state.
- Buku tamu punya state memuat, kosong, gagal, dan terisi, dan hanya menampilkan catatan yang dibuat setelah fitur rilis.
- Last.fm, Spotify, dan WakaTime menampilkan status jujur saat data kosong atau gagal, tanpa angka atau judul karangan.
- Tidak ada angka durasi lagu yang ditampilkan bila sumbernya tidak mengirim durasi.
- Lima lagu terakhir hanya tampil bila API mengirimnya, dan tidak pernah memakai daftar contoh.
- Riwayat tampil sebagai jalur bergelombang, bukan daftar lurus.
- Galeri selalu punya lima bingkai; slot kosong tetap digambar dan tidak menggeser tata letak.
- Caption galeri tidak pernah lebih dari dua baris, termasuk saat deskripsi mencapai 80 karakter.
- Setiap aksi admin (unggah, sembunyikan, tampilkan, hapus) mengubah database dan UI, atau menampilkan alasan gagal. Tidak ada sukses palsu.
- Data gagal dimuat menampilkan pesan, bukan ruang kosong.
- Navigasi hanya menuju bagian yang ada.
- Semua interaksi bisa dipakai dengan keyboard dan punya focus state.
- `prefers-reduced-motion` dihormati.
- Mobile 360px tidak memiliki overflow horizontal.
- Tidak ada angka, testimoni, atau klaim tanpa sumber.
- Halaman dijalankan dan setiap elemen diklik satu per satu, hasilnya dicatat.
- Video galeri dan pratinjau admin berjalan `autoPlay muted loop` tanpa kontrol, dan tetap menampilkan poster saat reduced motion.
- Rute admin menolak akun di luar `ADMIN_EMAILS` dan menolak permintaan lintas origin.
- Dial ENERGY 3 / RHYTHM 3 / MOTION 3 terlihat konsisten dari hero sampai footer.
