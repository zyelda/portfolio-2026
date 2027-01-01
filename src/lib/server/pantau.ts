import { put } from "@vercel/blob";
import type { Pantau } from "@/lib/isi/skema";
import { hasBlobStore, milikSendiri, removeBlobs } from "@/lib/server/blob";
import { getDb } from "@/lib/server/db";

/*
  Pemantau situs. Waktu jawab diukur dari server ini, dan 30 pemeriksaan
  terakhir disimpan di Neon. Tangkapan layarnya dari Microlink, yang jatah
  gratisnya kecil, jadi gambarnya disimpan di Blob dan diperbarui satu situs
  setiap kali pemeriksaan, paling cepat tujuh hari sekali.
*/

export type Cek = { t: string; ms: number; ok: boolean };
export type Status = { id: string; nama: string; alamat: string; gambar: string | null; gambarPada: string | null; cek: Cek[] };

const SIMPAN = 30;
const UMUR_GAMBAR = 7 * 86_400_000;
const JEDA_COBA = 12 * 3600_000;
const JARAK_CEK = 20_000;

type Baris = { url: string; checks: Cek[] | null; shot: string | null; shot_at: string | null; shot_try: string | null };

async function bacaBaris() {
  const sql = await getDb();
  if (!sql) return null;
  const rows = (await sql.query("select url, checks, shot, shot_at, shot_try from site_monitor")) as Baris[];
  return { sql, peta: new Map(rows.map((r) => [r.url, r])) };
}

const susun = (daftar: Pantau[], peta: Map<string, Baris>): Status[] =>
  daftar.map((p) => {
    const b = peta.get(p.alamat);
    return { id: p.id, nama: p.nama, alamat: p.alamat, gambar: b?.shot ?? null, gambarPada: b?.shot_at ? new Date(b.shot_at).toISOString() : null, cek: b?.checks ?? [] };
  });

export async function bacaStatus(daftar: Pantau[]): Promise<Status[]> {
  return susun(daftar, (await bacaBaris())?.peta ?? new Map());
}

async function ukur(alamat: string): Promise<Cek> {
  const mulai = performance.now();
  const t = new Date().toISOString();
  try {
    const response = await fetch(alamat, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const ms = Math.round(performance.now() - mulai);
    await response.body?.cancel();
    return { t, ms, ok: response.ok };
  } catch {
    return { t, ms: Math.round(performance.now() - mulai), ok: false };
  }
}

export async function periksaSemua(daftar: Pantau[]): Promise<Status[]> {
  const db = await bacaBaris();
  const terbaru = Math.max(0, ...daftar.map((p) => Date.parse(db?.peta.get(p.alamat)?.checks?.at(-1)?.t ?? "") || 0));
  if (db && Date.now() - terbaru < JARAK_CEK) return susun(daftar, db.peta);

  const hasil = await Promise.all(daftar.map((p) => ukur(p.alamat)));
  const peta = db?.peta ?? new Map<string, Baris>();
  await Promise.all(
    daftar.map(async (p, i) => {
      const lama = peta.get(p.alamat);
      const checks = [...(lama?.checks ?? []), hasil[i]].slice(-SIMPAN);
      peta.set(p.alamat, { url: p.alamat, shot: null, shot_at: null, shot_try: null, ...lama, checks });
      await db?.sql.query("insert into site_monitor (url, checks) values ($1, $2::jsonb) on conflict (url) do update set checks = excluded.checks", [p.alamat, JSON.stringify(checks)]);
    })
  );
  return susun(daftar, peta);
}

/* Mengembalikan alamat yang gambarnya baru, atau null kalau tidak ada yang perlu diperbarui. */
export async function perbaruiGambar(daftar: Pantau[]): Promise<string | null> {
  if (!hasBlobStore()) return null;
  const db = await bacaBaris();
  if (!db) return null;
  const kini = Date.now();
  const perlu = daftar
    .map((p) => ({ p, b: db.peta.get(p.alamat) }))
    .filter(({ b }) => b?.checks?.at(-1)?.ok && (!b.shot_at || kini - Date.parse(b.shot_at) > UMUR_GAMBAR) && (!b.shot_try || kini - Date.parse(b.shot_try) > JEDA_COBA))
    .sort((x, y) => (Date.parse(x.b?.shot_at ?? "") || 0) - (Date.parse(y.b?.shot_at ?? "") || 0))[0];
  if (!perlu) return null;
  const { p, b } = perlu;
  /* Dua pengunjung bisa sampai di sini bersamaan. Hanya yang pertama mengubah barisnya yang memakai kuota. */
  const giliran = await db.sql.query("update site_monitor set shot_try = now() where url = $1 and (shot_try is null or shot_try < $2) returning url", [p.alamat, new Date(kini - JEDA_COBA)]);
  if (!giliran.length) return null;

  const query = new URLSearchParams({ url: p.alamat, screenshot: "true", meta: "false", "viewport.width": "1280", "viewport.height": "800", "screenshot.type": "jpeg", waitForTimeout: "3500" });
  const response = await fetch(`https://api.microlink.io/?${query}`, { cache: "no-store", signal: AbortSignal.timeout(45_000) });
  const json = await response.json().catch(() => null);
  const sumber = json?.data?.screenshot?.url;
  if (!response.ok || typeof sumber !== "string") throw new Error(`Microlink ${response.status}: ${json?.code ?? "gagal"}`);

  const gambar = await fetch(sumber, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  const tipe = gambar.headers.get("content-type") ?? "";
  if (!gambar.ok || !/^image\/(jpeg|png|webp)/.test(tipe)) throw new Error("Gambar Microlink tidak terbaca");
  const blob = await put(`situs/pantau/${new URL(p.alamat).hostname}.${tipe.includes("png") ? "png" : tipe.includes("webp") ? "webp" : "jpg"}`, await gambar.arrayBuffer(), {
    access: "public",
    addRandomSuffix: true,
    contentType: tipe,
  });
  await db.sql.query("update site_monitor set shot = $2, shot_at = now() where url = $1", [p.alamat, blob.url]);
  if (milikSendiri(b?.shot)) await removeBlobs([b.shot]);
  return p.alamat;
}
