"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Dwi, Isi } from "@/lib/isi/skema";
import type { Bahasa } from "./toko";

/* Isi yang diatur pemilik di /admin, dibaca server lalu dibagikan ke semua bagian. */
export type RepoRingkas = { bahasa: { nama: string; persen: number }[]; commit: number; diperbarui: string };
type Bersama = {
  isi: Isi;
  qr: string;
  kini: number;
  /* Dari GitHub: ringkasan repo proyek utama, jumlah semua repo, pemakaian tiap bahasa, dan kontribusi mingguan. */
  repo: Record<string, RepoRingkas>;
  jumlahRepo: number;
  bahasaRepo: Record<string, number>;
  minggu: { w: number; n: number }[];
};
const Konteks = createContext<Bersama | null>(null);

export function IsiProvider({ children, ...nilai }: Bersama & { children: ReactNode }) {
  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useIsi() {
  const nilai = useContext(Konteks);
  if (!nilai) throw new Error("useIsi dipakai di luar IsiProvider.");
  return nilai;
}

/* Terjemahan yang belum diisi memakai teks Indonesianya. */
export const baca = (teks: Dwi, bahasa: Bahasa) => (bahasa === "en" && teks.en) || teks.id;

/* "2025-03" menjadi "Maret 2025", "2023" tetap "2023". */
export function tulisWaktu(waktu: string, bahasa: Bahasa) {
  const [tahun, bulan] = waktu.split("-").map(Number);
  if (!bulan) return String(tahun);
  return new Date(Date.UTC(tahun, bulan - 1, 1)).toLocaleDateString(bahasa === "en" ? "en-GB" : "id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
}

export const tulisTanggal = (iso: string, bahasa: Bahasa) => new Date(iso).toLocaleDateString(bahasa === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Makassar" });

export const waLink = (telepon: string, pesan?: string) => `https://wa.me/${telepon.replace(/\D/g, "")}${pesan ? `?text=${encodeURIComponent(pesan)}` : ""}`;
