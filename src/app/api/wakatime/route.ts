import { NextResponse } from "next/server";

export async function GET() {
  const API_KEY = process.env.WAKATIME_API_KEY;

  if (!API_KEY) {
    return NextResponse.json({ error: "API key WakaTime belum diisi." }, { status: 500 });
  }

  try {
    const response = await fetch(
      `https://wakatime.com/api/v1/users/current/stats/last_7_days?api_key=${API_KEY}`,
      { next: { revalidate: 3600 } }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "WakaTime tidak merespons." },
        { status: 502 }
      );
    }

    const data = await response.json();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch {
    return NextResponse.json({ error: "WakaTime gagal dimuat." }, { status: 500 });
  }
}