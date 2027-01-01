import { unstable_cache } from "next/cache";
import catatan from "@/data/lagu-terakhir.json";

export type Lagu = {
  title: string;
  artist: string;
  cover: string | null;
  playedAt: string | null;
  spotifyId?: string | null;
  preview?: string | null;
  /* Hanya untuk lagu yang sedang diputar: posisi lagu saat `at`. */
  progress?: { ms: number; durationMs: number; at: string } | null;
};
type Sumber = "statsfm" | "lastfm" | "listenbrainz";
export type Putaran = { status: "playing" | "last-played" | "recorded"; source: Sumber | "catatan"; track: Lagu };

type Hasil = { playing: Lagu | null; last: Lagu | null };

const lama = (seconds: unknown) => (Number(seconds) > 0 ? new Date(Number(seconds) * 1000).toISOString() : null);

/*
  stats.fm membaca Spotify pemilik langsung, tanpa kunci. Alamatnya dipakai
  aplikasi stats.fm sendiri tetapi tidak didokumentasikan resmi, jadi bentuk
  jawabannya diperiksa dan sumber lain tetap disiapkan. "Currently playing" dan
  "Recently played" harus publik di pengaturan privasi stats.fm.
*/
type Trek = {
  name?: string;
  durationMs?: number;
  artists?: { name?: string; image?: string }[];
  albums?: { name?: string; image?: string }[];
  externalIds?: { spotify?: string[] };
  spotifyPreview?: string | null;
  appleMusicPreview?: string | null;
};

async function mintaStatsfm<T>(user: string, path: string): Promise<T> {
  const response = await fetch(`https://api.stats.fm/api/v1/users/${encodeURIComponent(user)}/${path}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`stats.fm ${response.status}`);
  return response.json();
}

const namaArtis = (trek: Trek) => trek.artists?.map((a) => a.name).filter(Boolean).join(", ") ?? "";
const keLagu = (trek: Trek, playedAt: string | null): Lagu => ({
  title: trek.name ?? "",
  artist: namaArtis(trek),
  cover: trek.albums?.[0]?.image ?? null,
  playedAt,
  spotifyId: trek.externalIds?.spotify?.[0] ?? null,
  preview: trek.spotifyPreview ?? trek.appleMusicPreview ?? null,
});

async function dariStatsfm(user: string): Promise<Hasil> {
  const kini = (await mintaStatsfm<{ item?: { isPlaying?: boolean; progressMs?: number; date?: string; track?: Trek } }>(user, "streams/current"))?.item;
  if (kini?.track?.name) {
    const lagu = keLagu(kini.track, kini.isPlaying ? null : (kini.date ?? null));
    if (!kini.isPlaying) return { playing: null, last: lagu };
    if (Number.isFinite(kini.progressMs) && kini.track.durationMs) lagu.progress = { ms: kini.progressMs!, durationMs: kini.track.durationMs, at: new Date().toISOString() };
    return { playing: lagu, last: null };
  }
  const akhir = (await mintaStatsfm<{ items?: { track?: Trek; endTime?: string }[] }>(user, "streams/recent?limit=1"))?.items?.[0];
  return { playing: null, last: akhir?.track?.name ? keLagu(akhir.track, akhir.endTime ?? null) : null };
}

/* Sejak 1 Desember 2026 Last.fm menjawab error 33 kalau pemilik kunci tidak berlangganan Pro. */
async function dariLastfm(user: string, key: string): Promise<Hasil> {
  const query = new URLSearchParams({ method: "user.getrecenttracks", user, api_key: key, format: "json", limit: "2", extended: "0" });
  const response = await fetch(`https://ws.audioscrobbler.com/2.0/?${query}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  const json = await response.json().catch(() => null);
  if (!response.ok || json?.error) throw new Error(`Last.fm ${json?.error ?? response.status}: ${json?.message ?? "gagal"}`);

  type Entri = { name?: string; artist?: { "#text"?: string }; image?: { "#text"?: string }[]; date?: { uts?: string }; "@attr"?: { nowplaying?: string } };
  const raw = json?.recenttracks?.track;
  const entri: Entri[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const ubah = (e?: Entri): Lagu | null =>
    e?.name ? { title: e.name, artist: e.artist?.["#text"] ?? "", cover: e.image?.at(-1)?.["#text"] || null, playedAt: lama(e.date?.uts) } : null;

  return {
    playing: ubah(entri.find((e) => e["@attr"]?.nowplaying === "true")),
    last: ubah(entri.find((e) => e["@attr"]?.nowplaying !== "true")),
  };
}

async function dariListenBrainz(user: string): Promise<Hasil> {
  const baca = async (path: string): Promise<Lagu | null> => {
    const response = await fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(user)}/${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`ListenBrainz ${response.status}`);
    if (!response.headers.get("content-type")?.includes("json")) throw new Error("ListenBrainz meminta pemeriksaan peramban");
    const [listen] = (await response.json())?.payload?.listens ?? [];
    const meta = listen?.track_metadata;
    return meta?.track_name ? { title: meta.track_name, artist: meta.artist_name ?? "", cover: null, playedAt: lama(listen.listened_at) } : null;
  };
  const [playing, last] = await Promise.allSettled([baca("playing-now"), baca("listens?count=1")]);
  if (playing.status === "rejected" && last.status === "rejected") throw last.reason;
  return {
    playing: playing.status === "fulfilled" ? playing.value : null,
    last: last.status === "fulfilled" ? last.value : null,
  };
}

/* Lagu terakhir yang berhasil dibaca bertahan di cache selama sumbernya gagal. */
const statsfm = unstable_cache(dariStatsfm, ["musik-statsfm"], { revalidate: 5 });
const lastfm = unstable_cache(dariLastfm, ["musik-lastfm"], { revalidate: 20 });
const listenbrainz = unstable_cache(dariListenBrainz, ["musik-listenbrainz"], { revalidate: 30 });

export async function bacaPutaran(): Promise<Putaran> {
  const utama = process.env.STATSFM_USERNAME?.trim();
  const user = process.env.LASTFM_USERNAME?.trim();
  const key = process.env.LASTFM_API_KEY?.trim();
  const cadangan = process.env.LISTENBRAINZ_USERNAME?.trim();
  const sumber: [Sumber, () => Promise<Hasil>][] = [];
  if (utama) sumber.push(["statsfm", () => statsfm(utama)]);
  if (user && key) sumber.push(["lastfm", () => lastfm(user, key)]);
  if (cadangan) sumber.push(["listenbrainz", () => listenbrainz(cadangan)]);

  for (const [source, baca] of sumber) {
    try {
      const { playing, last } = await baca();
      if (playing) return { status: "playing", source, track: playing };
      if (last) return { status: "last-played", source, track: last };
    } catch (error) {
      console.warn("Musik:", error instanceof Error ? error.message : error);
    }
  }
  return { status: "recorded", source: "catatan", track: { ...catatan, cover: null } };
}

const rapi = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\(.*?\)|\[.*?\]|[^a-z0-9]+/g, " ").trim();

/* Cuplikan 30 detik resmi dan sampul dari Apple. Hanya dipakai kalau artis dan judulnya cocok. */
export const cariCuplikan = unstable_cache(
  async (title: string, artist: string) => {
    const query = new URLSearchParams({ term: `${artist} ${title}`, entity: "song", limit: "8", country: "ID" });
    const response = await fetch(`https://itunes.apple.com/search?${query}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`iTunes ${response.status}`);
    const { results = [] } = (await response.json()) as { results?: Record<string, string>[] };
    const cocok = results.find((r) => r.previewUrl && rapi(r.trackName) === rapi(title) && rapi(r.artistName).includes(rapi(artist).split(" ")[0]));
    return cocok
      ? { preview: cocok.previewUrl, cover: cocok.artworkUrl100?.replace("100x100", "600x600") ?? null, apple: cocok.trackViewUrl ?? null }
      : { preview: null, cover: null, apple: null };
  },
  ["musik-cuplikan"],
  { revalidate: 86_400 }
);

/* Isi rak: yang paling sering didengar, kapan, dan riwayatnya. Semuanya dari stats.fm. */
export const RENTANG = ["weeks", "months", "lifetime"] as const;
export type Rentang = (typeof RENTANG)[number];
export type Cakram = { id: string; nama: string; ket: string; kali: number | null; gambar: string[]; kecil: string | null; tautan: string | null; preview: string | null; pada?: string };
export type Selera = {
  artis: Cakram[];
  lagu: Cakram[];
  album: Cakram[];
  genre: Cakram[];
  riwayat: Cakram[];
  waktu: { ms: number; kali: number; lagu: number; artis: number; jam: number[]; hari: number; sejak: string | null } | null;
};

const kecilkan = (url?: string | null) => url?.replace("ab67616d0000b273", "ab67616d00001e02").replace("ab6761610000e5eb", "ab67616100005174").replace(/\/768x768/, "/240x240") ?? null;
const spotify = (jenis: string, id?: string) => (id ? `https://open.spotify.com/${jenis}/${id}` : null);
const keCakram = (trek: Trek, i: number): Cakram => {
  const gambar = trek.albums?.[0]?.image;
  return { id: `${i}${trek.externalIds?.spotify?.[0] ?? trek.name}`, nama: trek.name ?? "", ket: namaArtis(trek), kali: null, gambar: gambar ? [gambar] : [], kecil: kecilkan(gambar), tautan: spotify("track", trek.externalIds?.spotify?.[0]), preview: trek.spotifyPreview ?? trek.appleMusicPreview ?? null };
};

async function susunSelera(user: string, rentang: Rentang): Promise<Selera> {
  type Artis = { id: number; name: string; image?: string; genres?: string[]; externalIds?: { spotify?: string[] } };
  type Album = { id: number; name: string; image?: string; artists?: { name: string }[]; externalIds?: { spotify?: string[] } };
  type Hitung = { count: number; durationMs: number };
  const teratas = <T>(apa: string, n: number) => mintaStatsfm<{ items?: T[] }>(user, `top/${apa}?range=${rentang}&limit=${n}`).then((r) => r.items ?? []);
  const zona = "timeZone=Asia/Makassar";
  const [artis, lagu, album, genre, riwayat, jumlah, kapan, pertama] = await Promise.allSettled([
    teratas<{ artist: Artis }>("artists", 10),
    teratas<{ track: Trek }>("tracks", 10),
    teratas<{ album: Album; streams?: number | null }>("albums", 10),
    teratas<{ genre: { tag: string }; previewArtists?: { artist: Artis }[] }>("genres", 12),
    mintaStatsfm<{ items?: { track: Trek; endTime: string }[] }>(user, "streams/recent?limit=10").then((r) => r.items ?? []),
    mintaStatsfm<{ items: Hitung & { cardinality: { tracks: number; artists: number } } }>(user, `streams/stats?range=${rentang}`).then((r) => r.items),
    mintaStatsfm<{ items: { hours: Record<string, Hitung>; weekDays: Record<string, Hitung> } }>(user, `streams/stats/dates?range=${rentang}&${zona}`).then((r) => r.items),
    mintaStatsfm<{ items?: { endTime: string }[] }>(user, "streams?limit=1&order=asc").then((r) => r.items?.[0]?.endTime ?? null),
  ]);
  const ada = <T>(h: PromiseSettledResult<T>, kosong: T) => (h.status === "fulfilled" ? h.value : kosong);
  if ([artis, lagu, album, genre, riwayat, jumlah].every((h) => h.status === "rejected")) throw (artis as PromiseRejectedResult).reason;

  const daftarArtis = ada(artis, []).slice(0, 10);
  const putar = await Promise.all(daftarArtis.map(({ artist }) => mintaStatsfm<{ items: Hitung }>(user, `streams/artists/${artist.id}/stats`).then((r) => r.items.count, () => null)));
  const j = ada(jumlah, null);
  const k = ada(kapan, null);
  return {
    artis: daftarArtis.map(({ artist: a }, i) => ({ id: String(a.id), nama: a.name, ket: a.genres?.slice(0, 2).join(", ") ?? "", kali: putar[i] || null, gambar: a.image ? [a.image] : [], kecil: kecilkan(a.image), tautan: spotify("artist", a.externalIds?.spotify?.[0]), preview: null })),
    lagu: ada(lagu, []).slice(0, 10).map(({ track }, i) => keCakram(track, i)),
    album: ada(album, []).slice(0, 10).map(({ album: a, streams }) => ({ id: String(a.id), nama: a.name, ket: a.artists?.map((x) => x.name).join(", ") ?? "", kali: streams || null, gambar: a.image ? [a.image] : [], kecil: kecilkan(a.image), tautan: spotify("album", a.externalIds?.spotify?.[0]), preview: null })),
    genre: ada(genre, []).slice(0, 12).map(({ genre: g, previewArtists: p = [] }) => ({ id: g.tag, nama: g.tag, ket: [...new Set(p.map((x) => x.artist.name))].slice(0, 4).join(", "), kali: null, gambar: p.flatMap((x) => kecilkan(x.artist.image) ?? []).slice(0, 4), kecil: null, tautan: null, preview: null })),
    riwayat: ada(riwayat, []).slice(0, 10).map(({ track, endTime }, i) => ({ ...keCakram(track, i), pada: endTime })),
    waktu:
      j && k
        ? {
            ms: j.durationMs,
            kali: j.count,
            lagu: j.cardinality.tracks,
            artis: j.cardinality.artists,
            jam: Array.from({ length: 24 }, (_, i) => k.hours[i]?.count ?? 0),
            /* 1 Senin sampai 7 Minggu. */
            hari: Number(Object.entries(k.weekDays).sort((a, b) => b[1].count - a[1].count)[0]?.[0] ?? 0),
            sejak: ada(pertama, null),
          }
        : null,
  };
}

const selera = unstable_cache(susunSelera, ["musik-selera"], { revalidate: 900 });
export async function bacaSelera(rentang: Rentang): Promise<Selera> {
  const user = process.env.STATSFM_USERNAME?.trim();
  if (!user) throw new Error("STATSFM_USERNAME belum diisi");
  return selera(user, rentang);
}
