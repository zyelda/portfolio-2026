import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { IsiSalah, SKEMA, adalahKunci, periksa } from "@/lib/isi/skema";
import { requireAdmin } from "@/lib/server/admin-session";
import { milikSendiri, removeBlobs, sniffRemote } from "@/lib/server/blob";
import { hasDatabase } from "@/lib/server/db";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { bacaIsi, simpanIsi } from "@/lib/server/isi";
import { guardOrigin } from "@/lib/server/origin";
import { cleanText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";

const MAX_BYTES = 128 * 1024;

/* Semua alamat berkas di dalam satu bagian, beserta jenis isi yang diharapkan. */
function berkasDi(medan: (typeof SKEMA)[keyof typeof SKEMA]["medan"], nilai: unknown) {
  const hasil = new Map<string, "image" | "pdf">();
  for (const butir of [nilai].flat() as Record<string, unknown>[]) {
    for (const m of medan) {
      if (m.jenis !== "gambar" && m.jenis !== "pdf") continue;
      const url = butir?.[m.kunci];
      if (milikSendiri(url)) hasil.set(url, m.jenis === "pdf" ? "pdf" : "image");
    }
  }
  return hasil;
}

export async function GET(req: Request) {
  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);
  if (!hasDatabase()) return jsonError(503, "DATABASE_URL belum diisi di server.");
  try {
    return NextResponse.json({ isi: await bacaIsi() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin content read error:", error);
    return jsonError(500, "Isi situs gagal dimuat dari database.");
  }
}

/*
  Menyimpan satu bagian. Berkas yang baru dirujuk diperiksa isinya dulu.
  Berkas lama yang tidak dirujuk lagi dihapus setelah baris baru tersimpan.
*/
export async function PUT(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;
  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);
  if (!hasDatabase()) return jsonError(503, "DATABASE_URL belum diisi di server.");

  const parsed = await readJsonObject(req, MAX_BYTES);
  if (!parsed.ok) return parsed.response;
  const { bagian, nilai } = parsed.body;
  if (!adalahKunci(bagian)) return jsonError(400, "Bagian tidak dikenal.");

  const { medan } = SKEMA[bagian];
  let baru: string[] = [];
  try {
    const lama = berkasDi(medan, (await bacaIsi())[bagian]);
    baru = [...berkasDi(medan, nilai).keys()].filter((url) => !lama.has(url));

    const bersih = periksa(bagian, nilai, cleanText);
    /* Gambar dan PDF harus dari situs ini sendiri, kecuali medan yang memang menerima tautan. */
    for (const butir of [bersih].flat() as Record<string, string>[]) {
      const asing = medan.find((m) => (m.jenis === "gambar" || (m.jenis === "pdf" && !m.bolehTautan)) && butir[m.kunci]?.startsWith("https:") && !milikSendiri(butir[m.kunci]));
      if (asing) throw new IsiSalah(`${asing.label} harus diunggah lewat halaman ini.`);
    }
    const kini = berkasDi(medan, bersih);
    const jenis = await Promise.all(baru.map(async (url) => (await sniffRemote(url))?.kind === kini.get(url)));
    if (jenis.includes(false)) throw new IsiSalah("Isi berkas tidak cocok. Pakai PDF untuk dokumen, dan JPG, PNG, atau WebP untuk gambar.");

    await simpanIsi(bagian, bersih);
    revalidatePath("/", "layout");
    await removeBlobs([...lama.keys()].filter((url) => !kini.has(url)));
    return NextResponse.json({ nilai: bersih }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await removeBlobs(baru);
    if (error instanceof IsiSalah) return jsonError(400, error.message);
    console.error("Admin content write error:", error);
    return jsonError(500, "Gagal disimpan. Coba lagi.");
  }
}
