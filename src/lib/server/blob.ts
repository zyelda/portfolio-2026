import { del } from "@vercel/blob";

/*
  Berkas galeri diunggah langsung dari peramban ke Vercel Blob (lewat token
  sekali pakai dari /api/admin/upload), karena fungsi Vercel menolak badan
  permintaan di atas 4,5 MB. Akibatnya server tidak melihat berkas sebelum
  tersimpan, jadi pemeriksaan magic bytes dilakukan sesudahnya: beberapa
  byte pertama dibaca lewat Range, dan berkas yang tidak cocok langsung
  dihapus sebelum URL-nya boleh masuk database.
*/

type Sniffed = { mime: string; ext: string; kind: "image" | "video" };

function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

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
    if (["isom", "iso2", "iso5", "iso6", "mp41", "mp42", "avc1", "dash", "M4V ", "qt  "].includes(brand)) {
      return { mime: "video/mp4", ext: "mp4", kind: "video" };
    }
  }
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return { mime: "video/webm", ext: "webm", kind: "video" };
  }
  return null;
}

export const ALLOWED_UPLOAD_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
];

export function hasBlobStore() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

/* Token berbentuk vercel_blob_rw_<storeId>_<rahasia>. */
function storeId() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim() ?? "";
  const match = /^vercel_blob_rw_([a-z0-9]+)_/i.exec(token);
  return match?.[1]?.toLowerCase() ?? "";
}

/*
  Hanya URL dari store milik sendiri dan folder slot yang sama yang diterima.
  Tanpa ini, admin yang sesinya dicuri bisa menautkan galeri ke host mana pun.
*/
export function isOwnSlotUrl(value: unknown, slot: number): value is string {
  if (typeof value !== "string" || value.length > 500) return false;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    if (!url.hostname.endsWith(".public.blob.vercel-storage.com")) return false;

    const id = storeId();
    if (id && !url.hostname.toLowerCase().startsWith(`${id}.`)) return false;

    return url.pathname.startsWith(`/gallery/slot-${slot}/`);
  } catch {
    return false;
  }
}

export async function sniffRemote(url: string): Promise<Sniffed | null> {
  try {
    const response = await fetch(url, {
      headers: { Range: "bytes=0-63" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer()).slice(0, 64);
    return sniff(bytes);
  } catch {
    return null;
  }
}

export async function removeBlobs(urls: (string | null | undefined)[]) {
  const list = urls.filter((url): url is string => Boolean(url));
  if (!list.length || !hasBlobStore()) return;

  try {
    await del(list);
  } catch (error) {
    /* Berkas yatim tidak merusak tampilan, cukup dicatat. */
    console.error("Blob delete error:", error);
  }
}
