/*
  Satu sumber untuk alamat email dan tautan surel. Semua tombol "Kirim brief",
  tautan footer, menu, dan command menu memakai helper ini supaya subjek selalu
  ter-encode dan tidak ada alamat yang berbeda antar tempat.
*/

export const CONTACT_EMAIL = "zulmatoriq123@gmail.com";

export function mailtoHref(subject?: string) {
  const base = `mailto:${CONTACT_EMAIL}`;
  if (!subject) return base;
  return `${base}?subject=${encodeURIComponent(subject)}`;
}
