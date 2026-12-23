"use client";

import type { BeatId } from "./timeline";

/*
  Penghubung antara papan isi (DOM) dan engine. Papan mendaftarkan
  elemennya di sini; engine yang menentukan lebar, posisi, dan skalanya
  di dunia gambar. Pendaftaran yang datang sebelum engine siap disimpan dulu.
*/
type EngineLink = {
  registerBoard: (id: string, el: HTMLElement) => void;
  unregisterBoard: (id: string) => void;
  scrollToBeat: (id: BeatId, which?: number) => void;
};

const pending = new Map<string, HTMLElement>();
let link: EngineLink | null = null;

export function connectEngine(next: EngineLink | null) {
  link = next;
  if (next) pending.forEach((el, id) => next.registerBoard(id, el));
}

export function registerBoard(id: string, el: HTMLElement) {
  pending.set(id, el);
  link?.registerBoard(id, el);
}

export function unregisterBoard(id: string) {
  pending.delete(id);
  link?.unregisterBoard(id);
}

/* Tanpa engine (misalnya sebelum skrip dimuat) cukup gulir ke atas. */
export function scrollToBeat(id: BeatId, which = 0) {
  if (link) link.scrollToBeat(id, which);
  else if (id === "intro") window.scrollTo({ top: 0 });
}
