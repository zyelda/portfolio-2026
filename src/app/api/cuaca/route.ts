import { NextResponse } from "next/server";

/*
  Angin dan suhu di Mataram dari Open-Meteo (CC BY 4.0, tanpa kunci).
  Datanya berganti tiap 15 menit, jadi disimpan selama itu juga.
*/
const URL_CUACA =
  "https://api.open-meteo.com/v1/forecast?latitude=-8.58&longitude=116.1&current=temperature_2m,wind_speed_10m,wind_direction_10m&timezone=Asia%2FMakassar";

export async function GET() {
  try {
    const response = await fetch(URL_CUACA, { next: { revalidate: 900 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
    const { current } = await response.json();
    const data = {
      suhu: Number(current?.temperature_2m),
      angin: Number(current?.wind_speed_10m),
      dari: Number(current?.wind_direction_10m),
    };
    if (!Object.values(data).every(Number.isFinite)) throw new Error("Data cuaca tidak lengkap");
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
  } catch (error) {
    console.warn("Cuaca:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Cuaca belum bisa dimuat." }, { status: 502 });
  }
}
