import { NextResponse } from "next/server";
import { detailRepo } from "@/lib/server/github";
import { jsonError } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const nama = new URL(req.url).searchParams.get("nama") ?? "";
  if (!/^[\w.-]{1,100}$/.test(nama)) return jsonError(400, "Nama repo tidak terbaca.");
  try {
    const detail = await detailRepo(nama);
    if (!detail) return jsonError(404, "Repo itu tidak ditemukan.");
    return NextResponse.json(detail, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" } });
  } catch (error) {
    console.warn("Repo:", error instanceof Error ? error.message : error);
    return jsonError(502, "Data repo belum bisa dimuat.");
  }
}
