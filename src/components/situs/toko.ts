"use client";

import { useSyncExternalStore } from "react";

/* Keadaan kecil yang dibaca banyak bagian: bahasa, tenaga gerak, dan cuaca. */

export type Bahasa = "id" | "en";
export type Cuaca = { suhu: number; angin: number; dari: number };

const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((fn) => fn());
const langganan = (fn: () => void) => {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
};

let bahasa: Bahasa | null = null;
let cuaca: Cuaca | "gagal" | null = null;
let cuacaDiminta = false;

function bacaBahasa(): Bahasa {
  if (bahasa) return bahasa;
  const minta = new URLSearchParams(location.search).get("lang");
  let simpan: string | null = null;
  try {
    simpan = localStorage.getItem("bahasa");
  } catch {}
  bahasa = (minta ?? simpan) === "en" ? "en" : "id";
  document.documentElement.lang = bahasa;
  return bahasa;
}

export function gantiBahasa(baru: Bahasa) {
  bahasa = baru;
  document.documentElement.lang = baru;
  try {
    localStorage.setItem("bahasa", baru);
  } catch {}
  kabari();
}

export const useBahasa = () => useSyncExternalStore<Bahasa>(langganan, bacaBahasa, () => "id");

/*
  Gerak yang berjalan sendiri hanya hidup selama pengunjung bergerak. Setelah
  kursor, gulungan, dan papan ketik diam, geraknya melambat lalu berhenti
  sebelum lima detik, jadi halaman tidak memerlukan tombol jeda.
*/
const PENUH = 2400;
const HABIS = 4800;
let terakhir = 0;
const bangun = new Set<() => void>();
export const tenaga = () => {
  const t = Math.min(1, Math.max(0, (HABIS - (performance.now() - terakhir)) / (HABIS - PENUH)));
  return t * t * (3 - 2 * t);
};
function sentuh() {
  terakhir = performance.now();
  bangun.forEach((fn) => fn());
}
export function saatBangun(fn: () => void) {
  if (!bangun.size) {
    terakhir = performance.now();
    for (const jenis of ["pointermove", "pointerdown", "scroll", "keydown"]) addEventListener(jenis, sentuh, { passive: true });
  }
  bangun.add(fn);
  return () => {
    bangun.delete(fn);
    if (!bangun.size) for (const jenis of ["pointermove", "pointerdown", "scroll", "keydown"]) removeEventListener(jenis, sentuh);
  };
}

export const bacaCuaca = () => cuaca;
export function mintaCuaca() {
  if (cuacaDiminta) return;
  cuacaDiminta = true;
  fetch("/api/cuaca")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data: Cuaca) => (cuaca = data))
    .catch(() => (cuaca = "gagal"))
    .finally(kabari);
}
export const useCuaca = () => useSyncExternalStore(langganan, bacaCuaca, () => null);

const KURANG = "(prefers-reduced-motion: reduce)";
export const useKurangGerak = () =>
  useSyncExternalStore(
    (fn) => {
      const m = matchMedia(KURANG);
      m.addEventListener("change", fn);
      return () => m.removeEventListener("change", fn);
    },
    () => matchMedia(KURANG).matches,
    () => false
  );
