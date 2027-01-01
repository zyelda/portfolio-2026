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
  `create table if not exists site_content (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists site_monitor (
    url text primary key,
    checks jsonb not null default '[]'::jsonb,
    shot text,
    shot_at timestamptz,
    shot_try timestamptz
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
