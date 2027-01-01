import { NextResponse } from "next/server";
import { isiHari, kontribusi } from "@/lib/server/github";
import { jsonError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/* Tanpa parameter: kalender 53 minggu. Dengan ?tanggal=2026-12-27: isi satu hari. */
export async function GET(req: Request) {
  const tanggal = new URL(req.url).searchParams.get("tanggal");
  try {
    const hari = await kontribusi();
    if (!tanggal) {
      const akhir = hari.length - 1;
      const mulai = Math.max(0, akhir - 52 * 7 - new Date(hari[akhir].tanggal).getUTCDay());
      return NextResponse.json({ hari: hari.slice(mulai) }, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" } });
    }
    const ada = hari.find((h) => h.tanggal === tanggal);
    if (!ada) return jsonError(404, "Tanggal itu tidak ada di kalender.");
    const isi = ada.jumlah ? await isiHari(tanggal) : { repo: [], repoBaru: [], privat: 0 };
    return NextResponse.json({ ...ada, ...isi }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (error) {
    console.warn("Aktivitas:", error instanceof Error ? error.message : error);
    return jsonError(502, "Aktivitas GitHub belum bisa dimuat.");
  }
}
