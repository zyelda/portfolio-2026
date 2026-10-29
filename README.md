# Portfolio 2026

Portofolio pribadi Aditias Zulmatoriq. Dibangun dengan Next.js 16, React 19,
Tailwind CSS 4, dan Supabase.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Build produksi memakai `npm run build` lalu
`npm start`.

## Variabel lingkungan

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya.

| Variabel | Dipakai untuk |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Alamat proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Login admin di peramban |
| `SUPABASE_SERVICE_ROLE_KEY` | Route server buku tamu dan admin. Jangan beri awalan `NEXT_PUBLIC_` |
| `ADMIN_EMAILS` | Daftar email admin, dipisah koma. Kosong berarti akses admin ditutup |
| `GROQ_API_KEY` | Asisten halaman, hanya dibaca di server |
| `LASTFM_API_KEY`, `LASTFM_USERNAME` | Lagu yang sedang diputar |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` | Cadangan saat Last.fm kosong |
| `WAKATIME_API_KEY` | Statistik tujuh hari terakhir |
| `GITHUB_TOKEN` | Daftar repositori GitHub |

## Supabase

Jalankan `supabase/migrations/0001_gallery_and_moderation.sql` di SQL Editor.
Berkas itu membuat tabel `gallery_slots`, kolom `is_hidden` pada
`anonymous_messages`, bucket `gallery` dan `site-data`, serta policy RLS.

Panel admin ada di `/admin`. Akun harus terdaftar di `ADMIN_EMAILS`, atau punya
`app_metadata.role` bernilai `admin`. Token diperiksa di server sebelum kunci
service role dipakai.

## Struktur

- `src/app`: halaman dan route API.
- `src/components/sections`: bagian halaman.
- `src/components/admin`: panel galeri dan moderasi.
- `src/lib/server`: validasi, origin, rate limit, pembaca JSON.
- `DESIGN.md`: arah visual, aturan media, dan catatan keamanan.
