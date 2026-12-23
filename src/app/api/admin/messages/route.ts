import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/admin-session";
import { hasDatabase } from "@/lib/server/db";
import { deleteNote, readAdminNotes, setNoteHidden } from "@/lib/site-store";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const ADMIN_LIMIT = 100;
const MAX_ID_LENGTH = 64;

function readId(value: unknown) {
  if (typeof value !== "string") return "";
  const id = value.trim();
  return id.length > 0 && id.length <= MAX_ID_LENGTH ? id : "";
}

export async function GET(req: Request) {
  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  if (!hasDatabase()) return jsonError(503, "DATABASE_URL belum diisi di server.");

  try {
    const messages = await readAdminNotes(ADMIN_LIMIT);
    return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin messages read error:", error);
    return jsonError(500, "Pesan tidak bisa dimuat dari database.");
  }
}

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const id = readId(parsed.body.id);
  const hidden = parsed.body.hidden;
  if (!id || typeof hidden !== "boolean") {
    return jsonError(400, "Permintaan moderasi tidak lengkap.");
  }

  try {
    if (!(await setNoteHidden(id, hidden))) {
      return jsonError(409, "Status pesan tidak berubah. Muat ulang lalu coba lagi.");
    }
    return NextResponse.json({ id, is_hidden: hidden });
  } catch (error) {
    console.error("Admin moderation error:", error);
    return jsonError(500, "Status pesan gagal diubah.");
  }
}

export async function DELETE(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  const id = readId(new URL(req.url).searchParams.get("id"));
  if (!id) return jsonError(400, "Id pesan kosong.");

  try {
    if (!(await deleteNote(id))) {
      return jsonError(409, "Pesan tidak terhapus. Mungkin sudah tidak ada di database.");
    }
    return NextResponse.json({ id, deleted: true });
  } catch (error) {
    console.error("Admin delete error:", error);
    return jsonError(500, "Pesan gagal dihapus.");
  }
}
