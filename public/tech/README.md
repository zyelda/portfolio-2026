# Tech logo assets

Logo di folder ini dipakai oleh `src/components/ui/tech-icons.tsx` untuk
menandai alat yang benar-benar ada di Tech Stack. Semua berkas dirender
sebagai satu tinta lewat CSS `grayscale`, `brightness`, `contrast`, dan
`mix-blend-multiply`, jadi warna asli tidak pernah muncul di halaman.

## Sumber

| Berkas | Sumber | Lisensi berkas |
|---|---|---|
| `typescript.svg`, `javascript.svg`, `php.svg`, `nextjs.svg`, `react.svg`, `tailwindcss.svg`, `nodejs.svg`, `laravel.svg`, `prisma.svg`, `postgresql.svg`, `supabase.svg`, `git.svg`, `docker.svg`, `postman.svg`, `swift.svg`, `apple.svg` | [Devicon 2.18.0](https://github.com/devicons/devicon) via jsDelivr | MIT |
| `hapi.svg` | [hapi.dev](https://hapi.dev) | Logo Hapi |
| `aws-ec2.svg`, `aws-s3.svg`, `aws-iam.svg` | [aws-icons 3.3.0](https://github.com/MKAbuMattar/aws-icons), turunan dari AWS Architecture Icons | MIT |

## Catatan merek

Lisensi MIT mencakup kode dan berkas gambar, bukan merek dagang. Nama dan
logo TypeScript, JavaScript, PHP, Next.js, React, Tailwind CSS, Node.js,
Laravel, Hapi, Prisma, PostgreSQL, Supabase, AWS, Git, Docker, Postman,
Swift, dan Apple tetap milik pemiliknya masing-masing. Berkas di sini hanya
dipakai untuk mengidentifikasi teknologi yang disebut di halaman portofolio.

Ikon AWS diambil dari set Architecture Service dan sudah tidak memakai nama
layanan lengkap di alt text karena gambar ditandai dekoratif. Nama teknologi
yang terbaca tetap berasal dari teks di sebelah logo.

## Mengganti logo

1. Simpan SVG resmi di folder ini dengan nama yang sama.
2. Perbarui peta `MARKS` di `src/components/ui/tech-icons.tsx` bila nama
   berkas berubah.
3. Pastikan SVG punya `viewBox` dan tidak membawa latar kotak penuh, supaya
   `object-contain` dan `mix-blend-multiply` tetap rapi di kertas.
