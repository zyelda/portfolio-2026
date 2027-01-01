import { BAWAAN } from "@/lib/isi/bawaan";
import type { Isi, KunciIsi } from "@/lib/isi/skema";
import { SKEMA } from "@/lib/isi/skema";
import { getDb } from "@/lib/server/db";

/*
  Isi situs: bawaan dari kode, ditimpa baris tabel site_content yang disimpan
  pemilik lewat /admin. Satu baris untuk satu bagian.
*/
export async function bacaIsi(): Promise<Isi> {
  const sql = await getDb();
  if (!sql) return BAWAAN;
  const rows = (await sql.query("select key, value from site_content")) as { key: string; value: unknown }[];
  const isi: Record<string, unknown> = { ...BAWAAN };
  for (const { key, value } of rows) {
    if (!Object.hasOwn(SKEMA, key)) continue;
    const kunci = key as KunciIsi;
    if (SKEMA[kunci].jenis === "daftar") {
      if (Array.isArray(value)) isi[key] = value;
    } else if (value && typeof value === "object") {
      isi[key] = { ...BAWAAN[kunci], ...value };
    }
  }
  return isi as Isi;
}

/*
  Untuk halaman yang disimpan di cache. Kalau database mati saat halaman
  diperbarui, galatnya dilempar supaya Next.js tetap memakai halaman lama.
  Hanya saat build isi bawaan dipakai, karena belum ada halaman lama.
*/
export async function bacaIsiHalaman(): Promise<Isi> {
  try {
    return await bacaIsi();
  } catch (error) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn("Isi situs memakai bawaan:", error instanceof Error ? error.message : error);
    return BAWAAN;
  }
}

export async function simpanIsi(kunci: KunciIsi, nilai: unknown) {
  const sql = await getDb();
  if (!sql) throw new Error("Database belum siap.");
  await sql.query(
    `insert into site_content (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [kunci, JSON.stringify(nilai)]
  );
}
