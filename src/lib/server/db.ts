import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/*
  Neon lewat driver HTTP: setiap query adalah satu permintaan fetch, jadi
  tidak ada pool koneksi yang bocor di fungsi serverless. Database gratis
  Neon tidur saat sepi lalu bangun sendiri pada query berikutnya.
*/

let client: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;

/* Dijalankan sekali per instance, aman diulang. */
const SCHEMA = [
  `create table if not exists anonymous_messages (
    id text primary key default gen_random_uuid()::text,
    message text not null,
    created_at timestamptz not null default now(),
    is_hidden boolean not null default false
  )`,
  `create index if not exists anonymous_messages_public_idx
    on anonymous_messages (is_hidden, created_at desc)`,
  `create table if not exists gallery_slots (
    slot smallint primary key check (slot between 1 and 5),
    media_type text not null check (media_type in ('image', 'video')),
    media_url text not null,
    poster_url text,
    description text not null default '' check (char_length(description) <= 80),
    updated_at timestamptz not null default now()
  )`,
];

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/*
  Mengembalikan fungsi query yang siap dipakai, atau null kalau DATABASE_URL
  belum diisi. Pemanggil memutuskan pesan gagalnya sendiri.
*/
export async function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!client) client = neon(url);
  const sql = client;

  if (!schemaReady) {
    schemaReady = (async () => {
      for (const statement of SCHEMA) await sql.query(statement);
    })().catch((error) => {
      /* Gagal sekali jangan dikunci selamanya; coba lagi di permintaan berikut. */
      schemaReady = null;
      throw error;
    });
  }

  await schemaReady;
  return sql;
}
