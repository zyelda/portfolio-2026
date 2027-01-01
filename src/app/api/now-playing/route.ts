import { NextResponse } from "next/server";
import { bacaPutaran, cariCuplikan } from "@/lib/server/musik";

export const dynamic = "force-dynamic";

export async function GET() {
  const { status, source, track } = await bacaPutaran();
  const cuplikan = await cariCuplikan(track.title, track.artist).catch(() => ({ preview: null, cover: null, apple: null }));

  return NextResponse.json(
    {
      status,
      source,
      track: {
        title: track.title,
        artist: track.artist,
        playedAt: track.playedAt,
        progress: track.progress ?? null,
        cover: track.cover ?? cuplikan.cover,
        preview: track.preview ?? cuplikan.preview,
        apple: cuplikan.apple,
        spotify: track.spotifyId
          ? `https://open.spotify.com/track/${track.spotifyId}`
          : `https://open.spotify.com/search/${encodeURIComponent(`${track.title} ${track.artist}`.trim())}`,
      },
    },
    { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=5" } }
  );
}
