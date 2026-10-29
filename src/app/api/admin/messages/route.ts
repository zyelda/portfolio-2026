import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase-server";
import { deleteNote, readHiddenIds, setNoteHidden } from "@/lib/site-store";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/* Hanya catatan yang memang bisa tampil di dinding publik yang dikelola. */
const PUBLIC_SINCE = "2026-10-29T00:00:00.000Z";
const ADMIN_LIMIT = 100;
const MAX_ID_LENGTH = 64;

type Row = {
  id: string;
  message: string;
  created_at: string;
};

function readId(value: unknown) {
  if (typeof value !== "string") return "";
  const id = value.trim();
  return id.length > 0 && id.length <= MAX_ID_LENGTH ? id : "";
}

export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const [rows, hidden] = await Promise.all([
    guard.client
      .from("anonymous_messages")
      .select("id, message, created_at")
      .gte("created_at", PUBLIC_SINCE)
      .order("created_at", { ascending: false })
      .limit(ADMIN_LIMIT),
    readHiddenIds(guard.client),
  ]);

  if (rows.error) {
    return NextResponse.json(
      { error: "Pesan tidak bisa dimuat dari database." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      messages: (rows.data ?? []).map((row: Row) => ({
        ...row,
        is_hidden: hidden.has(String(row.id)),
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = await requireAdmin(req);
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const id = readId(parsed.body.id);
  const hidden = parsed.body.hidden;

  if (!id || typeof hidden !== "boolean") {
    return jsonError(400, "Permintaan moderasi tidak lengkap.");
  }

  const ok = await setNoteHidden(guard.client, id, hidden);

  if (!ok) {
    return jsonError(
      409,
      "Status pesan tidak berubah. Muat ulang lalu coba lagi."
    );
  }

  return NextResponse.json({ id, is_hidden: hidden });
}

export async function DELETE(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = await requireAdmin(req);
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const id = readId(new URL(req.url).searchParams.get("id"));
  if (!id) {
    return jsonError(400, "Id pesan kosong.");
  }

  const ok = await deleteNote(guard.client, id);

  if (!ok) {
    return jsonError(
      409,
      "Pesan tidak terhapus. Mungkin sudah tidak ada di database."
    );
  }

  return NextResponse.json({ id, deleted: true });
}
