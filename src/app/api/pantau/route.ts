import { after, NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { bacaIsi } from "@/lib/server/isi";
import { guardOrigin } from "@/lib/server/origin";
import { bacaStatus, perbaruiGambar, periksaSemua } from "@/lib/server/pantau";
import { rateLimit } from "@/lib/server/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const daftar = async () => (await bacaIsi()).pantau.filter((p) => p.tampil);
const gagal = (error: unknown) => {
  console.warn("Pantau:", error instanceof Error ? error.message : error);
  return jsonError(502, "Pemantau belum bisa dimuat.");
};

export async function GET() {
  try {
    return NextResponse.json({ situs: await bacaStatus(await daftar()) }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" } });
  } catch (error) {
    return gagal(error);
  }
}

/* Memeriksa semua situs sekarang juga, lalu memperbarui satu tangkapan layar setelah jawabannya terkirim. */
export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;
  const limit = rateLimit("pantau", req, 12, 10 * 60 * 1000);
  if (!limit.ok) return jsonError(429, "Terlalu sering diperiksa. Tunggu beberapa menit.", { "Retry-After": String(limit.retryAfter) });
  try {
    const situs = await daftar();
    const hasil = await periksaSemua(situs);
    after(() => perbaruiGambar(situs).catch((error) => console.warn("Gambar pantau:", error instanceof Error ? error.message : error)));
    return NextResponse.json({ situs: hasil }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return gagal(error);
  }
}
