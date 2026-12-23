import {
  GALLERY_SLOTS,
  clampDescription,
  emptyGalleryItem,
  isMediaType,
  type GalleryItem,
} from "@/lib/gallery";
import { getDb } from "@/lib/server/db";

/*
  Semua akses data situs lewat sini: galeri lima slot dan buku tamu di Neon.
  Route handler tidak menulis SQL sendiri, supaya batas antara catatan publik
  dan catatan tersembunyi hanya didefinisikan sekali.
*/

type Note = { id: string; message: string; created_at: string };
type AdminNote = Note & { is_hidden: boolean };

type Row = Record<string, unknown>;

function toIso(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : null;
}

function toNote(row: Row): Note {
  return {
    id: String(row.id),
    message: String(row.message ?? ""),
    created_at: toIso(row.created_at) ?? new Date(0).toISOString(),
  };
}

export async function readGallery(): Promise<GalleryItem[]> {
  const sql = await getDb();
  const slots = new Map<number, GalleryItem>(
    GALLERY_SLOTS.map((slot) => [slot, emptyGalleryItem(slot)])
  );

  if (!sql) return [...slots.values()];

  const rows = (await sql.query(
    "select slot, media_type, media_url, poster_url, description, updated_at from gallery_slots"
  )) as Row[];

  for (const row of rows) {
    const item = slots.get(Number(row.slot));
    if (!item) continue;
    item.mediaType = isMediaType(row.media_type) ? row.media_type : null;
    item.mediaUrl = row.media_url ? String(row.media_url) : null;
    item.posterUrl = row.poster_url ? String(row.poster_url) : null;
    item.description = clampDescription(String(row.description ?? ""));
    item.updatedAt = toIso(row.updated_at);
  }

  return [...slots.values()];
}

export async function writeGalleryItem(item: GalleryItem): Promise<GalleryItem | null> {
  const sql = await getDb();
  if (!sql || !item.mediaType || !item.mediaUrl) return null;

  const rows = (await sql.query(
    `insert into gallery_slots (slot, media_type, media_url, poster_url, description, updated_at)
     values ($1, $2, $3, $4, $5, now())
     on conflict (slot) do update set
       media_type = excluded.media_type,
       media_url = excluded.media_url,
       poster_url = excluded.poster_url,
       description = excluded.description,
       updated_at = now()
     returning slot, media_type, media_url, poster_url, description, updated_at`,
    [item.slot, item.mediaType, item.mediaUrl, item.posterUrl, clampDescription(item.description)]
  )) as Row[];

  const row = rows[0];
  if (!row) return null;

  return {
    slot: Number(row.slot),
    mediaType: isMediaType(row.media_type) ? row.media_type : null,
    mediaUrl: String(row.media_url),
    posterUrl: row.poster_url ? String(row.poster_url) : null,
    description: String(row.description ?? ""),
    updatedAt: toIso(row.updated_at),
  };
}

export async function clearGallerySlot(slot: number): Promise<boolean> {
  const sql = await getDb();
  if (!sql) return false;
  await sql.query("delete from gallery_slots where slot = $1", [slot]);
  return true;
}

export async function readPublicNotes(limit: number): Promise<Note[]> {
  const sql = await getDb();
  if (!sql) throw new Error("DATABASE_URL belum diisi.");

  const rows = (await sql.query(
    `select id, message, created_at from anonymous_messages
     where is_hidden = false
     order by created_at desc limit $1`,
    [limit]
  )) as Row[];

  return rows.map(toNote);
}

export async function insertNote(message: string): Promise<Note> {
  const sql = await getDb();
  if (!sql) throw new Error("DATABASE_URL belum diisi.");

  const rows = (await sql.query(
    "insert into anonymous_messages (message) values ($1) returning id, message, created_at",
    [message]
  )) as Row[];

  return toNote(rows[0]);
}

export async function readAdminNotes(limit: number): Promise<AdminNote[]> {
  const sql = await getDb();
  if (!sql) throw new Error("DATABASE_URL belum diisi.");

  const rows = (await sql.query(
    `select id, message, created_at, is_hidden from anonymous_messages
     order by created_at desc limit $1`,
    [limit]
  )) as Row[];

  return rows.map((row) => ({ ...toNote(row), is_hidden: Boolean(row.is_hidden) }));
}

/* Berhasil hanya bila baris yang dimaksud benar-benar berubah. */
export async function setNoteHidden(id: string, hidden: boolean): Promise<boolean> {
  const sql = await getDb();
  if (!sql) return false;

  const rows = (await sql.query(
    "update anonymous_messages set is_hidden = $2 where id = $1 returning is_hidden",
    [id, hidden]
  )) as Row[];

  return rows.length === 1 && Boolean(rows[0].is_hidden) === hidden;
}

export async function deleteNote(id: string): Promise<boolean> {
  const sql = await getDb();
  if (!sql) return false;

  const rows = (await sql.query(
    "delete from anonymous_messages where id = $1 returning id",
    [id]
  )) as Row[];

  return rows.length === 1;
}
