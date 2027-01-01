// Mencoba setiap layanan sekali dan mencetak statusnya. Isi kunci tidak pernah dicetak.
// Jalankan:  npm run check:services
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { neon } from "@neondatabase/serverless";
import { list } from "@vercel/blob";

// Sama dengan src/instrumentation-node.ts: 250 ms bawaan Node terlalu singkat dari Indonesia.
setDefaultAutoSelectFamilyAttemptTimeout(2500);

const env = (name) => process.env[name]?.trim() ?? "";
const missing = (...names) => names.filter((name) => !env(name));

async function get(url, headers, wait = 8000) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(wait) });
  const json = await response.json().catch(() => null);
  return { response, json };
}

const checks = [
  {
    name: "Database (Neon)",
    needs: ["DATABASE_URL"],
    run: async () => {
      const [row] = await neon(env("DATABASE_URL")).query("select current_database() as name");
      return `terhubung ke ${row.name}`;
    },
  },
  {
    name: "Penyimpanan berkas (Vercel Blob)",
    needs: ["BLOB_READ_WRITE_TOKEN"],
    run: async () => {
      const { blobs } = await list({ prefix: "situs/", limit: 100 });
      return `${blobs.length} berkas situs`;
    },
  },
  {
    name: "Kata sandi admin",
    needs: ["ADMIN_PASSWORD"],
    run: async () => {
      if (env("ADMIN_PASSWORD").length < 8) throw new Error("minimal 8 karakter");
      return "terpasang";
    },
  },
  {
    name: "Tanya jawab (Groq)",
    needs: ["GROQ_API_KEY"],
    run: async () => {
      const { response } = await get("https://api.groq.com/openai/v1/models", { Authorization: `Bearer ${env("GROQ_API_KEY")}` });
      if (!response.ok) throw new Error(`ditolak (${response.status})`);
      return "kunci diterima";
    },
  },
  {
    name: "Musik (stats.fm)",
    needs: ["STATSFM_USERNAME"],
    run: async () => {
      const base = `https://api.stats.fm/api/v1/users/${encodeURIComponent(env("STATSFM_USERNAME"))}`;
      const { response, json } = await get(base);
      if (response.status === 404) throw new Error("profil tidak ditemukan");
      if (!response.ok) throw new Error(`ditolak (${response.status})`);
      const izin = json?.item?.privacySettings ?? {};
      const tutup = [["currentlyPlaying", "Currently playing"], ["recentlyPlayed", "Recently played"]].filter(([k]) => izin[k] === false);
      if (tutup.length) throw new Error(`masih privat: ${tutup.map(([, l]) => l).join(", ")}`);
      const kini = (await get(`${base}/streams/current`)).json?.item;
      return kini?.isPlaying ? `sedang diputar: ${kini.track?.name}` : "profil terbaca, tidak ada lagu yang sedang diputar";
    },
  },
  {
    name: "Musik (Last.fm)",
    needs: ["LASTFM_USERNAME", "LASTFM_API_KEY"],
    run: async () => {
      const query = new URLSearchParams({ method: "user.getrecenttracks", user: env("LASTFM_USERNAME"), api_key: env("LASTFM_API_KEY"), format: "json", limit: "1" });
      const { json } = await get(`https://ws.audioscrobbler.com/2.0/?${query}`);
      if (json?.error === 33) throw new Error("perlu langganan Last.fm Pro (error 33)");
      if (json?.error) throw new Error(json.message);
      return `lagu terakhir: ${[json?.recenttracks?.track].flat()[0]?.name ?? "belum ada"}`;
    },
  },
  {
    name: "Musik cadangan (ListenBrainz)",
    needs: ["LISTENBRAINZ_USERNAME"],
    run: async () => {
      const url = `https://api.listenbrainz.org/1/user/${encodeURIComponent(env("LISTENBRAINZ_USERNAME"))}/listens?count=1`;
      // Servernya kadang butuh belasan detik, jadi ditunggu lebih lama.
      const { response, json } = await get(url, {}, 25_000);
      if (response.status === 404) throw new Error("nama pengguna tidak ditemukan");
      if (!response.ok) throw new Error(`ditolak (${response.status})`);
      if (!json) throw new Error("meminta pemeriksaan peramban");
      const last = json?.payload?.listens?.[0]?.track_metadata?.track_name;
      return last ? `lagu terakhir: ${last}` : "akun terbaca, belum ada lagu tercatat";
    },
  },
  {
    name: "Waktu coding (WakaTime)",
    needs: ["WAKATIME_LANGUAGES_URL"],
    run: async () => {
      const { response, json } = await get(env("WAKATIME_LANGUAGES_URL"));
      if (!response.ok || !Array.isArray(json?.data)) throw new Error(`tautan tidak terbaca (${response.status})`);
      return `${json.data.length} bahasa`;
    },
  },
  {
    name: "Proyek (GitHub)",
    needs: ["GITHUB_TOKEN"],
    run: async () => {
      const { response, json } = await get("https://api.github.com/rate_limit", { Authorization: `Bearer ${env("GITHUB_TOKEN")}`, "User-Agent": "portfolio" });
      if (!response.ok) throw new Error(`token ditolak (${response.status})`);
      return `sisa ${json.rate.remaining} permintaan jam ini`;
    },
  },
];

const results = await Promise.all(
  checks.map(async ({ name, needs, run }) => {
    const empty = missing(...needs);
    if (empty.length) return ["KOSONG", name, `isi ${empty.join(", ")}`];
    try {
      return ["SIAP", name, await run()];
    } catch (error) {
      return ["GAGAL", name, error instanceof Error ? error.message : String(error)];
    }
  })
);

for (const [status, name, detail] of results) console.log(`${status.padEnd(7)} ${name.padEnd(32)} ${detail}`);
