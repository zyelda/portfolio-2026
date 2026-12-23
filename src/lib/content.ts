/*
  Satu sumber untuk alamat email dan tautan surel, supaya subjek selalu
  ter-encode dan alamatnya sama di semua tempat.
*/

export const CONTACT_EMAIL = "zulmatoriq123@gmail.com";

export function mailtoHref(subject?: string) {
  const base = `mailto:${CONTACT_EMAIL}`;
  if (!subject) return base;
  return `${base}?subject=${encodeURIComponent(subject)}`;
}
