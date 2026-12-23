import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/admin-session";
import { hasDatabase } from "@/lib/server/db";
import { isOwnSlotUrl, removeBlobs, sniffRemote } from "@/lib/server/blob";
import { clearGallerySlot, readGallery, writeGalleryItem } from "@/lib/site-store";
import { GALLERY_SLOTS, MAX_GALLERY_DESCRIPTION, clampDescription, isMediaType } from "@/lib/gallery";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { cleanText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";

function readSlot(value: unknown) {
  const slot = Number(value);
  return GALLERY_SLOTS.includes(slot as (typeof GALLERY_SLOTS)[number]) ? slot : 0;
}

export async function GET(req: Request) {
  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  if (!hasDatabase()) return jsonError(503, "DATABASE_URL belum diisi di server.");

  try {
    const slots = await readGallery();
    return NextResponse.json({ slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin gallery read error:", error);
    return jsonError(500, "Galeri gagal dimuat dari database.");
  }
}

/*
  Satu slot per permintaan. Klien sudah mengunggah berkas ke Blob dan
  mengirim URL-nya di sini. URL dicek milik store sendiri dan folder slot
  yang benar, isinya dicek dari magic bytes, baru baris database ditulis.
  Berkas lama dihapus hanya setelah baris baru tersimpan.
*/
export async function PUT(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  if (!hasDatabase()) return jsonError(503, "DATABASE_URL belum diisi di server.");

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const slot = readSlot(body.slot);
  if (!slot) return jsonError(400, "Slot harus 1 sampai 5.");

  const description = clampDescription(cleanText(String(body.description ?? "")));
  const current = (await readGallery()).find((row) => row.slot === slot);
  const next = { ...(current ?? { slot, mediaType: null, mediaUrl: null, posterUrl: null, updatedAt: null }), description };
  const fresh: string[] = [];

  if (body.mediaUrl !== undefined && body.mediaUrl !== null) {
    const posterUrl = body.posterUrl ?? null;
    const candidates = [body.mediaUrl, posterUrl].filter(Boolean);

    if (!isMediaType(body.mediaType) || !isOwnSlotUrl(body.mediaUrl, slot)) {
      await removeBlobs(candidates.filter((url) => isOwnSlotUrl(url, slot)) as string[]);
      return jsonError(400, "Berkas tidak berasal dari folder slot ini.");
    }
    if (posterUrl !== null && !isOwnSlotUrl(posterUrl, slot)) {
      await removeBlobs([body.mediaUrl]);
      return jsonError(400, "Poster tidak berasal dari folder slot ini.");
    }

    const sniffed = await sniffRemote(body.mediaUrl);
    if (!sniffed || sniffed.kind !== body.mediaType) {
      await removeBlobs([body.mediaUrl, posterUrl as string | null]);
      return jsonError(415, "Isi berkas tidak cocok. Pakai WebP, PNG, JPG, MP4, atau WebM.");
    }

    let poster: string | null = null;
    if (posterUrl) {
      const posterType = await sniffRemote(posterUrl as string);
      if (posterType?.kind === "image") poster = posterUrl as string;
      else await removeBlobs([posterUrl as string]);
    }

    next.mediaType = body.mediaType;
    next.mediaUrl = body.mediaUrl;
    next.posterUrl = poster;
    fresh.push(body.mediaUrl, ...(poster ? [poster] : []));
  }

  if (!next.mediaUrl || !next.mediaType) {
    return jsonError(400, "Pilih gambar atau video untuk slot ini.");
  }

  try {
    const saved = await writeGalleryItem(next);
    if (!saved) throw new Error("Baris tidak tersimpan.");

    const replaced = [current?.mediaUrl, current?.posterUrl].filter(
      (url): url is string => Boolean(url) && !fresh.includes(url as string) && url !== saved.mediaUrl && url !== saved.posterUrl
    );
    await removeBlobs(replaced);

    return NextResponse.json(
      { slot: saved, descriptionLimit: MAX_GALLERY_DESCRIPTION },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Admin gallery write error:", error);
    await removeBlobs(fresh);
    return jsonError(500, "Slot gagal disimpan. Coba lagi.");
  }
}

export async function DELETE(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  const slot = readSlot(new URL(req.url).searchParams.get("slot"));
  if (!slot) return jsonError(400, "Slot harus 1 sampai 5.");

  try {
    const current = (await readGallery()).find((row) => row.slot === slot);
    if (!(await clearGallerySlot(slot))) throw new Error("Database belum siap.");
    await removeBlobs([current?.mediaUrl, current?.posterUrl]);
    return NextResponse.json({ slot, cleared: true });
  } catch (error) {
    console.error("Admin gallery clear error:", error);
    return jsonError(500, "Slot gagal dikosongkan. Coba lagi.");
  }
}
