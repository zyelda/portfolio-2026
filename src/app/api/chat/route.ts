import { NextResponse } from "next/server";
import { jawab, KuotaHabis } from "@/lib/server/ai";
import { kontribusi, semuaRepo } from "@/lib/server/github";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { bacaIsi } from "@/lib/server/isi";
import { guardOrigin } from "@/lib/server/origin";
import { rateLimit } from "@/lib/server/rate-limit";
import { cleanText, MAX_CHAT_LENGTH, parseText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const limit = rateLimit("chat", req, 12, 10 * 60 * 1000);
  if (!limit.ok) return jsonError(429, "Terlalu banyak pertanyaan. Tunggu beberapa menit.", { "Retry-After": String(limit.retryAfter) });
  if (!process.env.GROQ_API_KEY?.trim()) return jsonError(503, "Asisten belum siap. Coba lagi nanti.");

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;
  const message = parseText(parsed.body.message, MAX_CHAT_LENGTH, "Pesan");
  if (!message.ok) return jsonError(400, message.error);
  const teks = (v: unknown, maks: number) => (typeof v === "string" ? cleanText(v).slice(0, maks) : "");

  try {
    const [isi, repo, hari] = await Promise.all([bacaIsi(), semuaRepo().catch(() => []), kontribusi().catch(() => [])]);
    const hasil = await jawab(message.value, isi, repo, hari, teks(parsed.body.repo, 100) || null, teks(parsed.body.sebelum, 700));
    if (!hasil.reply) return jsonError(404, "Repo itu belum berisi kode yang bisa dibaca.");
    return NextResponse.json(hasil, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof KuotaHabis) return jsonError(429, "Jatah pertanyaan sedang habis. Coba lagi nanti.");
    console.error("AI Error:", error);
    return jsonError(500, "Asisten sedang tidak bisa menjawab.");
  }
}
