export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

type Track = {
  title: string;
  artist: string;
  album?: string;
  albumImageUrl?: string | null;
  songUrl?: string | null;
  progressMs?: number;
  durationMs?: number;
};

type RecentTrack = Track & {
  playedAt?: string;
};

type PlaybackPayload = {
  status: "playing" | "last-played" | "idle";
  track?: Track;
  source?: "spotify" | "lastfm";
  playedAt?: string;
  recent: RecentTrack[];
};

const TIMEOUT = 5000;
const RECENT_LIMIT = 5;

let spotifyToken: { value: string; expiresAt: number } | null = null;

type LastfmEntry = {
  name?: string;
  url?: string;
  artist?: { "#text"?: string; name?: string };
  album?: { "#text"?: string };
  image?: { size?: string; "#text"?: string }[];
  date?: { uts?: string };
  "@attr"?: { nowplaying?: string };
};

function mapLastfmEntry(entry: LastfmEntry): RecentTrack | null {
  if (!entry?.name) return null;

  const images = Array.isArray(entry.image) ? entry.image : [];
  const image =
    images.find((item) => item.size === "extralarge")?.["#text"] ||
    images.find((item) => item.size === "large")?.["#text"] ||
    null;

  return {
    title: entry.name,
    artist: entry.artist?.["#text"] ?? entry.artist?.name ?? "",
    album: entry.album?.["#text"] || undefined,
    albumImageUrl: image,
    songUrl: entry.url ?? null,
    playedAt: entry.date?.uts
      ? new Date(Number(entry.date.uts) * 1000).toISOString()
      : undefined,
  };
}

/*
  Last.fm adalah sumber utama. Akun gratis tetap bisa dibaca tanpa OAuth,
  dan status "now playing" dikirim langsung oleh scrobbler. Respons ini tidak
  membawa durasi, jadi posisi lagu tidak dihitung. Lima entri setelah lagu
  aktif dipakai sebagai riwayat.
*/
async function fromLastfm(): Promise<PlaybackPayload | null> {
  const apiKey = process.env.LASTFM_API_KEY;
  const username = process.env.LASTFM_USERNAME;
  if (!apiKey || !username) return null;

  const response = await fetch(
    `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${encodeURIComponent(
      username
    )}&api_key=${apiKey}&format=json&limit=${RECENT_LIMIT + 1}`,
    { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) }
  );

  if (!response.ok) return null;

  const json = await response.json();
  const raw = json?.recenttracks?.track;
  const entries: LastfmEntry[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const mapped = entries
    .map(mapLastfmEntry)
    .filter((item): item is RecentTrack => Boolean(item));

  if (!mapped.length) return null;

  const nowPlaying = entries[0]?.["@attr"]?.nowplaying === "true";
  const [current, ...rest] = mapped;

  return {
    status: nowPlaying ? "playing" : "last-played",
    source: "lastfm",
    playedAt: current.playedAt,
    track: current,
    recent: rest.slice(0, RECENT_LIMIT),
  };
}

async function getSpotifyToken() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) return null;

  if (spotifyToken && spotifyToken.expiresAt > Date.now() + 30_000) {
    return spotifyToken.value;
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT),
  });

  if (!response.ok) return null;

  const json = await response.json();
  if (!json?.access_token) return null;

  spotifyToken = {
    value: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };

  return spotifyToken.value;
}

type SpotifyItem = {
  name: string;
  artists?: { name: string }[];
  album?: { name?: string; images?: { url: string }[] };
  external_urls?: { spotify?: string };
  progress_ms?: number;
  duration_ms?: number;
};

type SpotifyRecentEntry = {
  track?: SpotifyItem;
  played_at?: string;
};

function mapSpotifyItem(item: SpotifyItem): Track {
  return {
    title: item.name,
    artist: item.artists?.map((artist) => artist.name).join(", ") ?? "",
    album: item.album?.name,
    albumImageUrl: item.album?.images?.[0]?.url ?? null,
    songUrl: item.external_urls?.spotify ?? null,
    progressMs: item.progress_ms,
    durationMs: item.duration_ms,
  };
}

function trackKey(track: Track) {
  return `${track.title}::${track.artist}`;
}

/*
  Spotify Web API adalah cadangan saat Last.fm kosong atau gagal. Jalur ini
  butuh refresh token dengan scope user-read-currently-playing dan
  user-read-recently-played. Permintaan status dan riwayat dijalankan
  bersamaan supaya route tidak menunggu dua kali.
*/
async function fromSpotify(): Promise<PlaybackPayload | null> {
  const token = await getSpotifyToken();
  if (!token) return null;

  const headers = { Authorization: `Bearer ${token}` };

  const [currentResponse, recentResponse] = await Promise.all([
    fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT),
    }).catch(() => null),
    fetch(
      `https://api.spotify.com/v1/me/player/recently-played?limit=${
        RECENT_LIMIT + 1
      }`,
      { headers, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) }
    ).catch(() => null),
  ]);

  let current: Track | null = null;
  let status: "playing" | "last-played" = "last-played";
  let playedAt: string | undefined;

  if (currentResponse?.status === 200) {
    const json = await currentResponse.json().catch(() => null);
    if (json?.item) {
      current = mapSpotifyItem({
        ...json.item,
        progress_ms: json.progress_ms,
      });

      if (json.is_playing === false) {
        current.progressMs = undefined;
      } else {
        status = "playing";
      }
    }
  }

  let recentItems: SpotifyRecentEntry[] = [];
  if (recentResponse?.ok) {
    const json = await recentResponse.json().catch(() => null);
    recentItems = Array.isArray(json?.items) ? json.items : [];
  }

  const mappedRecent = recentItems
    .filter(
      (entry): entry is SpotifyRecentEntry & { track: SpotifyItem } =>
        Boolean(entry?.track)
    )
    .map((entry) => ({
      ...mapSpotifyItem(entry.track),
      playedAt: entry.played_at,
    }));

  if (current) {
    const match = mappedRecent.find(
      (item) => trackKey(item) === trackKey(current as Track)
    );
    if (status === "last-played" && match?.playedAt) {
      playedAt = match.playedAt;
    }

    return {
      status,
      source: "spotify",
      playedAt,
      track: current,
      recent: mappedRecent
        .filter((item) => trackKey(item) !== trackKey(current as Track))
        .slice(0, RECENT_LIMIT),
    };
  }

  const [first, ...rest] = mappedRecent;
  if (!first) return null;

  return {
    status: "last-played",
    source: "spotify",
    playedAt: first.playedAt,
    track: first,
    recent: rest.slice(0, RECENT_LIMIT),
  };
}

export async function GET() {
  try {
    const lastfm = await fromLastfm();
    if (lastfm) {
      return NextResponse.json(lastfm, {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      });
    }

    const spotify = await fromSpotify();
    if (spotify) {
      return NextResponse.json(spotify, {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      });
    }

    return NextResponse.json(
      { status: "idle", recent: [] },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("NOW PLAYING ERROR:", error);
    return NextResponse.json(
      { status: "unavailable", recent: [] },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  }
}
