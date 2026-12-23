import { NextResponse } from "next/server";
import { hasDatabase } from "@/lib/server/db";
import { insertNote, readPublicNotes } from "@/lib/site-store";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { MAX_GUESTBOOK_LENGTH, parseText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";

const NOTE_LIMIT = 12;

export async function GET() {
  if (!hasDatabase()) {
    return jsonError(503, "Buku tamu belum terhubung ke database.");
  }

  try {
    const notes = await readPublicNotes(NOTE_LIMIT);
    return NextResponse.json({ notes }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Guestbook read error:", error);
    return jsonError(500, "Catatan belum bisa dimuat.");
  }
}

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const limit = rateLimit("guestbook", req, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak catatan. Tunggu beberapa menit." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  if (!hasDatabase()) {
    return jsonError(503, "Buku tamu belum siap menerima catatan.");
  }

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const message = parseText(parsed.body.message, MAX_GUESTBOOK_LENGTH, "Pesan");
  if (!message.ok) return jsonError(400, message.error);

  try {
    const note = await insertNote(message.value);
    return NextResponse.json(
      { success: true, note },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Guestbook insert error:", error);
    return jsonError(500, "Pesan gagal disimpan.");
  }
}
