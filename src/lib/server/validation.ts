/*
  Pembersih teks untuk semua input pengguna. React sudah meng-escape teks saat
  render, jadi fungsi ini bukan pengganti escaping. Tugasnya membuang karakter
  yang tidak terlihat, karakter kendali, dan penanda arah bidi yang bisa
  menyamarkan isi pesan atau merusak tata letak dinding.
*/

const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;
const BIDI = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const ZERO_WIDTH = /[\u200b-\u200d\u2060\ufeff]/g;

export const MAX_GUESTBOOK_LENGTH = 280;
export const MAX_CHAT_LENGTH = 500;

export function cleanText(value: string) {
  return value
    .normalize("NFC")
    .replace(CONTROL, " ")
    .replace(BIDI, "")
    .replace(ZERO_WIDTH, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type ParsedText =
  | { ok: true; value: string }
  | { ok: false; error: string };

export function parseText(
  value: unknown,
  maxLength: number,
  label: string
): ParsedText {
  if (typeof value !== "string") {
    return { ok: false, error: `${label} tidak terbaca.` };
  }

  const cleaned = cleanText(value);

  if (!cleaned) {
    return { ok: false, error: `${label} tidak boleh kosong.` };
  }

  if (cleaned.length > maxLength) {
    return { ok: false, error: `${label} maksimal ${maxLength} karakter.` };
  }

  return { ok: true, value: cleaned };
}
