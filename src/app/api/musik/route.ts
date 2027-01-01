import { NextResponse } from "next/server";
import { bacaSelera, RENTANG, type Rentang } from "@/lib/server/musik";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rentang = new URL(request.url).searchParams.get("rentang") ?? "weeks";
  if (!RENTANG.includes(rentang as Rentang)) return NextResponse.json({ error: "Rentang tidak dikenal." }, { status: 400 });
  try {
    return NextResponse.json(await bacaSelera(rentang as Rentang), { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
  } catch (error) {
    console.warn("Musik:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "stats.fm belum bisa dibaca." }, { status: 502 });
  }
}
