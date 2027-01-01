// Memantau stats.fm selama dua menit. Putar, ganti, dan jeda lagu di Spotify
// untuk melihat berapa cepat perubahannya terbaca. Baris hanya muncul saat
// keadaan berubah, jadi waktunya bisa dicocokkan dengan saat tombol ditekan.
const user = (process.argv[2] ?? process.env.STATSFM_USERNAME ?? "").trim();
if (!user) {
  console.error("Isi STATSFM_USERNAME di .env.local, atau: npm run check:music -- namapengguna");
  process.exit(1);
}

const url = `https://api.stats.fm/api/v1/users/${encodeURIComponent(user)}/streams/current`;
const menit = (ms) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const akhir = Date.now() + 120_000;
let lalu;

while (Date.now() < akhir) {
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`stats.fm menjawab ${response.status}`);
    const { item } = await response.json();
    const kini = item?.isPlaying ? `${item.track?.name} (${item.track?.artists?.[0]?.name ?? "?"})` : "tidak ada lagu";
    if (kini !== lalu) {
      const posisi = item?.isPlaying ? `, posisi ${menit(item.progressMs ?? 0)}` : "";
      console.log(`${new Date().toLocaleTimeString("id-ID")}  ${kini}${posisi}`);
      lalu = kini;
    }
  } catch (error) {
    console.log(`${new Date().toLocaleTimeString("id-ID")}  gagal: ${error.message}`);
  }
  await new Promise((selesai) => setTimeout(selesai, 3000));
}
