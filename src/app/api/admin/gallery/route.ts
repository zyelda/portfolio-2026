import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase-server";
import {
  clearGalleryRecord,
  readGallery,
  readGalleryItems,
  writeGalleryRecord,
} from "@/lib/site-store";
import {
  GALLERY_SLOTS,
  MAX_GALLERY_DESCRIPTION,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  clampDescription,
  emptyGalleryRecord,
  isMediaType,
  type GalleryRecord,
} from "@/lib/gallery";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError } from "@/lib/server/http";
import { cleanText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";

const MAX_FORM_BYTES = MAX_VIDEO_BYTES + MAX_IMAGE_BYTES + 1024 * 1024;

type Sniffed = { mime: string; ext: string; kind: "image" | "video" };

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

/*
  Tipe berkas ditentukan dari isinya, bukan dari header Content-Type kiriman.
  Header itu mudah dipalsukan, dan bucket galeri bisa dipakai menyimpan berkas
  yang bukan gambar kalau server hanya percaya pada klien.
*/
function sniff(bytes: Uint8Array): Sniffed | null {
  if (bytes.length < 12) return null;

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg", kind: "image" };
  }

  if (ascii(bytes, 0, 4) === "\x89PNG") {
    return { mime: "image/png", ext: "png", kind: "image" };
  }

  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    return { mime: "image/webp", ext: "webp", kind: "image" };
  }

  if (ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4);
    if (brand === "avif" || brand === "avis") {
      return { mime: "image/avif", ext: "avif", kind: "image" };
    }
    if (["isom", "iso2", "mp41", "mp42", "avc1", "dash", "M4V ", "qt  "].includes(brand)) {
      return { mime: "video/mp4", ext: "mp4", kind: "video" };
    }
  }

  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return { mime: "video/webm", ext: "webm", kind: "video" };
  }

  return null;
}

function randomSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const slots = await readGalleryItems(guard.client);
  return NextResponse.json({ slots }, { headers: { "Cache-Control": "no-store" } });
}

/*
  Satu slot disimpan per permintaan. Berkas baru diunggah lebih dulu, baris
  database ditulis setelahnya, dan berkas lama baru dihapus kalau keduanya
  berhasil. Urutan itu mencegah slot menunjuk ke berkas yang sudah hilang.
*/
export async function PUT(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = await requireAdmin(req);
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_FORM_BYTES) {
    return jsonError(413, "Berkas terlalu besar untuk satu slot.");
  }

  const form = await req.formData().catch(() => null);
  if (!form) {
    return jsonError(400, "Form tidak terbaca.");
  }

  const slot = Number(form.get("slot"));
  if (!GALLERY_SLOTS.includes(slot as (typeof GALLERY_SLOTS)[number])) {
    return jsonError(400, "Slot harus 1 sampai 5.");
  }

  const description = clampDescription(
    cleanText(String(form.get("description") ?? ""))
  );
  const providedType = form.get("mediaType");
  const media = form.get("media");
  const poster = form.get("poster");

  const current =
    (await readGallery(guard.client)).find((row) => row.slot === slot) ??
    emptyGalleryRecord(slot);

  const record: GalleryRecord = { ...current, description };
  const uploaded: string[] = [];

  if (media instanceof File && media.size > 0) {
    const type = isMediaType(providedType)
      ? providedType
      : media.type.startsWith("video/")
        ? "video"
        : "image";

    const limit = type === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (media.size > limit) {
      return jsonError(
        413,
        type === "video"
          ? "Video melebihi 12 MB. Kompres dulu sebelum diunggah."
          : "Gambar melebihi 5 MB."
      );
    }

    const bytes = new Uint8Array(await media.arrayBuffer());
    const sniffed = sniff(bytes);

    if (!sniffed || sniffed.kind !== type) {
      return jsonError(
        415,
        "Isi berkas tidak cocok. Pakai WebP, PNG, JPG, MP4, atau WebM."
      );
    }

    const path = `slot-${slot}/${Date.now()}-${randomSuffix()}.${sniffed.ext}`;
    const { error } = await guard.client.storage
      .from("gallery")
      .upload(path, bytes, {
        contentType: sniffed.mime,
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      return jsonError(502, `Berkas gagal diunggah: ${error.message}`);
    }

    uploaded.push(path);
    record.mediaPath = path;
    record.mediaType = type;
    record.posterPath = null;
  }

  if (poster instanceof File && poster.size > 0) {
    if (poster.size > MAX_IMAGE_BYTES) {
      return jsonError(413, "Poster melebihi 5 MB.");
    }

    const bytes = new Uint8Array(await poster.arrayBuffer());
    const sniffed = sniff(bytes);

    if (!sniffed || sniffed.kind !== "image") {
      return jsonError(415, "Poster harus berupa gambar.");
    }

    const path = `slot-${slot}/poster-${Date.now()}-${randomSuffix()}.${sniffed.ext}`;
    const { error } = await guard.client.storage
      .from("gallery")
      .upload(path, bytes, {
        contentType: sniffed.mime,
        cacheControl: "31536000",
        upsert: false,
      });

    if (!error) {
      uploaded.push(path);
      record.posterPath = path;
    }
  }

  if (!record.mediaPath || !record.mediaType) {
    return jsonError(400, "Pilih gambar atau video untuk slot ini.");
  }

  const saved = await writeGalleryRecord(guard.client, record);

  if (!saved) {
    /* Jangan tinggalkan berkas yatim kalau barisnya gagal ditulis. */
    if (uploaded.length) {
      await guard.client.storage.from("gallery").remove(uploaded);
    }
    return jsonError(500, "Slot gagal disimpan. Coba lagi.");
  }

  const replaced = [current.mediaPath, current.posterPath].filter(
    (path): path is string => Boolean(path) && !uploaded.includes(path as string)
  );

  if (replaced.length) {
    await guard.client.storage.from("gallery").remove(replaced);
  }

  const slots = await readGalleryItems(guard.client);
  const savedSlot = slots.find((row) => row.slot === slot);

  return NextResponse.json(
    {
      slot: savedSlot,
      descriptionLimit: MAX_GALLERY_DESCRIPTION,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = await requireAdmin(req);
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const slot = Number(new URL(req.url).searchParams.get("slot"));
  if (!GALLERY_SLOTS.includes(slot as (typeof GALLERY_SLOTS)[number])) {
    return jsonError(400, "Slot harus 1 sampai 5.");
  }

  const current = (await readGallery(guard.client)).find((row) => row.slot === slot);
  const cleared = await clearGalleryRecord(guard.client, slot);

  if (!cleared) {
    return jsonError(500, "Slot gagal dikosongkan. Coba lagi.");
  }

  const paths = [current?.mediaPath, current?.posterPath].filter(
    (path): path is string => Boolean(path)
  );

  if (paths.length) {
    await guard.client.storage.from("gallery").remove(paths);
  }

  return NextResponse.json({ slot, cleared: true });
}
