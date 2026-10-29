/*
  Galeri depan punya lima slot tetap, bukan koleksi bebas. Slot adalah
  keputusan komposisi: bingkai kelima sudah digambar di halaman sebelum ada
  isinya. Konstanta di sini dipakai bersama oleh API, panel admin, dan
  komponen polaroid supaya batasnya tidak berbeda antar tempat.
*/

export const GALLERY_SLOTS = [1, 2, 3, 4, 5] as const;
export const GALLERY_SLOT_COUNT = GALLERY_SLOTS.length;

/* Deskripsi dibatasi supaya caption dua baris tidak pernah mendorong bingkai. */
export const MAX_GALLERY_DESCRIPTION = 80;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 12 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 15;

/* Sisi terpanjang gambar setelah dikompresi di browser. */
export const IMAGE_MAX_EDGE = 1600;
export const IMAGE_TARGET_BYTES = 260 * 1024;

export type MediaType = "image" | "video";

export type GalleryItem = {
  slot: number;
  mediaType: MediaType | null;
  mediaUrl: string | null;
  posterUrl: string | null;
  description: string;
  updatedAt: string | null;
};

/* Bentuk yang disimpan di database maupun di manifest Storage. */
export type GalleryRecord = {
  slot: number;
  mediaType: MediaType | null;
  mediaPath: string | null;
  posterPath: string | null;
  description: string;
  updatedAt: string | null;
};

export function emptyGalleryItem(slot: number): GalleryItem {
  return {
    slot,
    mediaType: null,
    mediaUrl: null,
    posterUrl: null,
    description: "",
    updatedAt: null,
  };
}

export function emptyGalleryRecord(slot: number): GalleryRecord {
  return {
    slot,
    mediaType: null,
    mediaPath: null,
    posterPath: null,
    description: "",
    updatedAt: null,
  };
}

export function isMediaType(value: unknown): value is MediaType {
  return value === "image" || value === "video";
}

export function clampDescription(value: string) {
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > MAX_GALLERY_DESCRIPTION
    ? trimmed.slice(0, MAX_GALLERY_DESCRIPTION).trimEnd()
    : trimmed;
}
