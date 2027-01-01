# Aditias Zulmatoriq

Portofolio pribadi saya, UI/UX designer dan web developer di Lombok. Saya
mahasiswa Teknik Informatika Universitas Mataram angkatan 2023, dan terbuka untuk
magang serta freelance.

**Situs:** https://zoelmatoriq.vercel.app

## Karya pilihan

| Karya | Isinya | Tautan |
|---|---|---|
| Garis Rinjani | Peta web 3D Pulau Lombok yang mengikuti waktu dan cuaca nyata | [Situs](https://garis-rinjani.pages.dev) · [Kode](https://github.com/zyelda/garis-rinjani) |
| BISINDO Lens | Latihan membaca abjad Bahasa Isyarat Indonesia lewat kamera, diproses di browser | [Situs](https://bisindo-lens.vercel.app) · [Kode](https://github.com/zyelda/BISINDO-Lens) |
| Berkas | Ruang kerja investigasi sumber publik dengan graf koneksi antar temuan | [Situs](https://nexus-osint-lyart.vercel.app) · [Kode](https://github.com/zyelda/nexus-osint) |
| GIS SPPG Mataram | Peta sekolah dan dapur gizi dengan jangkauan 1, 2, dan 3 km, tim tiga orang | [Kode](https://github.com/zyelda/gis-sppg-sekolah) |

## Tentang situs ini

- Partikel WebGL di layar pertama mengalir searah angin di Mataram (Open-Meteo), lalu berkumpul menjadi kartu nama saat digulir.
- Kartu nama 3D yang bisa diperbesar, diseret, dan dibalik. QR-nya menyimpan kontak.
- Relief gelombang yang mengalir dihitung di WebGL2 dari data 15 KB, dan diam saat pengunjung diam.
- Satu kolom tulis yang mengirim kebutuhan pengunjung langsung ke WhatsApp.
- Studi kasus tiap proyek diisi dari GitHub: bahasa, ritme commit, dan perubahan terakhir.
- Pengunjung bisa bertanya tentang isi kode. AI (Groq) membaca berkas di repo publik, lalu menjawab dengan tautan ke baris aslinya.
- Pemantau situs: status, waktu jawab, dan screenshot terbaru (Microlink).
- Perjalanan hidup dan peta kontribusi setahun memakai data kontribusi GitHub. Tekan satu hari untuk melihat commit-nya.
- Lagu Spotify yang sedang atau terakhir diputar, dari stats.fm, di piringan yang bisa digeser. Artis, lagu, album, genre, jam dengar, dan riwayatnya bisa dibuka, dan cuplikannya bisa diputar.
- Waktu coding dari WakaTime.
- Bahasa Indonesia dan Inggris. Gerak berhenti sendiri saat pengunjung diam dan mengikuti pengaturan perangkat.

## Mengubah isi

Buka `/admin` dan masuk dengan `ADMIN_PASSWORD`. Yang bisa diubah tanpa menyentuh
kode: sertifikat, karya, pengetahuan AI, kebutuhan pengunjung, jejak, alat, situs
yang dipantau, profil, kontak, berkas CV dan portofolio, serta bagian mana yang
ditampilkan. Halaman depan diperbarui begitu disimpan. Isi awalnya ada di `src/lib/isi/bawaan.ts`.

Dibangun dengan Next.js 16, React 19, TypeScript, Tailwind CSS 4, Neon
(Postgres), dan Vercel Blob.

## Menjalankan di komputer

Perlu Node.js 20.9 atau lebih baru.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`. Semua variabel dijelaskan di `.env.example`:

| Variabel | Dipakai untuk |
|---|---|
| `DATABASE_URL` | Neon, menyimpan isi situs yang diubah lewat `/admin` dan hasil pemantau. Tabel dibuat sendiri pada query pertama |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob, menyimpan unggahan dari `/admin` dan tangkapan layar pemantau |
| `ADMIN_PASSWORD` | Login `/admin`, minimal 8 karakter |
| `GROQ_API_KEY`, `GROQ_MODEL` | Tanya jawab |
| `STATSFM_USERNAME` | Lagu Spotify yang sedang diputar. Isi dengan ID dari alamat profil stats.fm |
| `LASTFM_USERNAME`, `LASTFM_API_KEY` | Cadangan musik. Perlu Last.fm Pro sejak Desember 2026 |
| `LISTENBRAINZ_USERNAME` | Cadangan musik berikutnya |
| `WAKATIME_LANGUAGES_URL`, `WAKATIME_ACTIVITY_URL` | Tautan share JSON WakaTime |
| `GITHUB_TOKEN` | Studi kasus, peta kontribusi, dan tanya isi kode. Peta kontribusi wajib memakai token |

| Perintah | Fungsi |
|---|---|
| `npm run build` | Build produksi |
| `npm run lint` | Periksa kode dengan ESLint |
| `npm run check:music` | Pantau stats.fm selama dua menit untuk melihat seberapa cepat lagu terbaca |
| `npm run check:services` | Coba setiap layanan sekali, tanpa mencetak isi kunci |

## Sumber data

- Angin dan cuaca: [Open-Meteo](https://open-meteo.com), lisensi CC BY 4.0. Kreditnya juga ada di `/humans.txt`.
- Musik: stats.fm. Rangkumannya ada di `GET /api/musik?rentang=weeks|months|lifetime`.
- Kontribusi, repo, dan commit: GitHub. Waktu coding: WakaTime. Screenshot: Microlink.

## Struktur

- `src/app`: halaman dan route API.
- `src/components/situs`: halaman depan. `latar.tsx` menggambar partikel, `jejak.tsx` menggambar jalan waktu, `teks.ts` berisi semua tulisan dalam dua bahasa.
- `src/lib/isi`: skema isi situs dan nilai bawaannya. Formulir admin dan pemeriksaan di server dibuat dari skema yang sama.
- `src/data`: lagu cadangan.
- `src/components/admin`: formulir di halaman pemilik.
- `src/lib/server`: GitHub, AI, pemantau situs, musik, validasi, dan sesi admin.

## Kontak

[LinkedIn](https://linkedin.com/in/aditias-zulmatoriq-5174752a6) ·
[Instagram](https://instagram.com/zoelmatoriq) ·
[GitHub](https://github.com/zyelda)
