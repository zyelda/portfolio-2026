# Portfolio 2026

Portofolio pribadi Aditias Zulmatoriq. Dibangun dengan Next.js 16, React 19,
Tailwind CSS 4, Neon (Postgres), dan Vercel Blob.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Build produksi memakai `npm run build`.

## Variabel lingkungan

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya. Penjelasan tiap
variabel ada di berkas itu.

| Variabel | Dipakai untuk |
|---|---|
| `DATABASE_URL` | Neon, buku tamu dan galeri. Tabel dibuat sendiri pada query pertama |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob, berkas galeri |
| `ADMIN_PASSWORD` | Login `/admin`, minimal 8 karakter |
| `GROQ_API_KEY`, `GROQ_MODEL` | Jawaban burung di puncak pohon |
| `LISTENBRAINZ_USERNAME` | Lagu yang sedang atau terakhir diputar |
| `WAKATIME_LANGUAGES_URL`, `WAKATIME_ACTIVITY_URL` | Tautan share JSON WakaTime |
| `GITHUB_TOKEN` | Daftar repositori GitHub |

## Memeriksa layanan

```bash
npm run check:services
```

Perintah ini membaca `.env.local`, mencoba setiap layanan sekali, lalu mencetak
mana yang siap dan mana yang kuncinya belum diisi. Isi kunci tidak dicetak.

Halaman pemilik ada di `/admin` dan hanya meminta `ADMIN_PASSWORD`.

## Struktur

- `src/app`: halaman dan route API.
- `src/components/tree`: halaman depan. `engine` menggambar pohon dan semua papan di kanvas, `boards` berisi teks dan tombolnya.
- `src/components/admin`: galeri dan catatan di halaman pemilik.
- `src/lib/server`: validasi, origin, rate limit, pembaca JSON.
