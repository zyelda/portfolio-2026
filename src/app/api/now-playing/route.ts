import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/*
  Musik dibaca dari ListenBrainz, yang mencatat pemutaran Spotify pemilik di
  semua perangkat. Profilnya terbuka, jadi cukup nama pengguna tanpa kunci.
*/

type Track = {
  title: string;
  artist: string;
  albumImageUrl: string | null;
  songUrl: string;
};

type Listen = {
  track_metadata?: {
    track_name?: string;
    artist_name?: string;
    additional_info?: { origin_url?: string; spotify_id?: string };
    mbid_mapping?: { caa_id?: number; caa_release_mbid?: string };
  };
};

const HISTORY_COUNT = 6;

function toTrack({ track_metadata: meta }: Listen): Track | null {
  if (!meta?.track_name) return null;

  const title = meta.track_name;
  const artist = meta.artist_name ?? "";
  const { spotify_id, origin_url } = meta.additional_info ?? {};
  const { caa_id, caa_release_mbid } = meta.mbid_mapping ?? {};

  return {
    title,
    artist,
    albumImageUrl:
      caa_id && caa_release_mbid ? `https://coverartarchive.org/release/${caa_release_mbid}/${caa_id}-250.jpg` : null,
    songUrl:
      [spotify_id, origin_url].find((url) => url?.startsWith("https://open.spotify.com/track/")) ??
      `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`.trim())}`,
  };
}

async function readTracks(username: string, path: string, timeout: number): Promise<Track[]> {
  const response = await fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(username)}/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`ListenBrainz ${response.status}`);

  const json = await response.json();
  const listens: Listen[] = Array.isArray(json?.payload?.listens) ? json.payload.listens : [];
  return listens.map(toTrack).filter((track): track is Track => track !== null);
}

/* Servernya kadang butuh belasan detik atau menjawab 500, jadi dicoba dua kali. */
async function readPatiently(username: string, path: string) {
  return readTracks(username, path, 15_000).catch(() => readTracks(username, path, 15_000));
}

/* Pengunjung mendapat hasil terakhir dari cache sementara yang baru diambil di belakang. */
const readHistory = unstable_cache(
  (username: string) => readPatiently(username, `listens?count=${HISTORY_COUNT}`),
  ["listenbrainz-history"],
  { revalidate: 60 }
);

const readNow = unstable_cache(
  async (username: string) => {
    const [track] = await readPatiently(username, "playing-now");
    return { at: Date.now(), track: track ?? null };
  },
  ["listenbrainz-now"],
  { revalidate: 15 }
);

/*
  Setelah situs lama sepi, isi cache bisa berumur berjam-jam. Status
  "sedang diputar" cepat basi, jadi yang lebih tua dari 30 detik ditanyakan
  langsung, dan yang lebih tua dari lima menit tidak pernah dipakai.
*/
async function currentTrack(username: string): Promise<Track | null> {
  const cached = await readNow(username);
  const age = Date.now() - cached.at;
  if (age < 30_000) return cached.track;

  try {
    const [track] = await readTracks(username, "playing-now", 4000);
    return track ?? null;
  } catch {
    return age < 5 * 60_000 ? cached.track : null;
  }
}

function reply(status: "playing" | "last-played" | "idle" | "unavailable", track: Track | null = null) {
  const cache = status === "unavailable" ? "no-store" : "public, s-maxage=10, stale-while-revalidate=20";
  return NextResponse.json({ status, track }, { headers: { "Cache-Control": cache } });
}

/*
  "idle" berarti belum ada lagu yang tercatat. "unavailable" berarti datanya
  gagal dibaca, supaya halaman tidak mengaku belum ada lagu.
*/
export async function GET() {
  const username = process.env.LISTENBRAINZ_USERNAME?.trim();
  if (!username) return reply("unavailable");

  const [now, history] = await Promise.allSettled([currentTrack(username), readHistory(username)]);
  const recent = history.status === "fulfilled" ? history.value : [];
  const playing = now.status === "fulfilled" ? now.value : null;

  if (playing) {
    /* Lagu yang sedang diputar datang tanpa sampul; dipinjam dari riwayat bila lagunya sama. */
    const known = recent.find((track) => track.title === playing.title && track.artist === playing.artist);
    return reply("playing", { ...playing, albumImageUrl: playing.albumImageUrl ?? known?.albumImageUrl ?? null });
  }

  if (recent[0]) return reply("last-played", recent[0]);
  if (history.status === "fulfilled") return reply("idle");

  console.warn("Musik:", history.reason instanceof Error ? history.reason.message : history.reason);
  return reply("unavailable");
}
