"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Status } from "@/lib/server/pantau";

export type Muat<T> = { kind: "memuat" } | { kind: "gagal" } | { kind: "siap"; data: T };

/* url null berarti belum perlu diambil. */
export function useAmbil<T>(url: string | null): [Muat<T>, () => void] {
  const [isi, setIsi] = useState<{ url: string | null; muat: Muat<T> }>({ url: null, muat: { kind: "memuat" } });
  const [putaran, setPutaran] = useState(0);
  useEffect(() => {
    if (!url) return;
    const batal = new AbortController();
    fetch(url, { signal: batal.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: T) => setIsi({ url, muat: { kind: "siap", data } }))
      .catch(() => {
        if (!batal.signal.aborted) setIsi({ url, muat: { kind: "gagal" } });
      });
    return () => batal.abort();
  }, [url, putaran]);
  const ulang = useCallback(() => {
    setIsi({ url: null, muat: { kind: "memuat" } });
    setPutaran((n) => n + 1);
  }, []);
  return [isi.url === url ? isi.muat : { kind: "memuat" }, ulang];
}

/* Hasil pemantau dipakai dua bagian (Karya dan Pantau), jadi disimpan sekali di sini. */
type Pantauan = { kind: "memuat" | "siap" | "gagal"; memeriksa: boolean; situs: Status[] };
const KOSONG: Pantauan = { kind: "memuat", memeriksa: false, situs: [] };
let pantauan = KOSONG;
let diminta = false;
const pendengar = new Set<() => void>();
const ubah = (baru: Partial<Pantauan>) => {
  pantauan = { ...pantauan, ...baru };
  pendengar.forEach((fn) => fn());
};

export async function periksaSitus() {
  if (pantauan.memeriksa) return;
  ubah({ memeriksa: true });
  try {
    const response = await fetch("/api/pantau", { method: "POST" });
    if (!response.ok) throw new Error(String(response.status));
    ubah({ kind: "siap", memeriksa: false, situs: (await response.json()).situs });
  } catch {
    ubah({ kind: pantauan.situs.length ? "siap" : "gagal", memeriksa: false });
  }
}

const BASI = 10 * 60_000;
export function mintaPantau() {
  if (diminta) return;
  diminta = true;
  fetch("/api/pantau")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(({ situs }: { situs: Status[] }) => {
      ubah({ kind: "siap", situs });
      if (situs.some((s) => !s.cek.length || Date.now() - Date.parse(s.cek.at(-1)!.t) > BASI)) void periksaSitus();
    })
    .catch(() => ubah({ kind: "gagal" }));
}

export const usePantauan = () =>
  useSyncExternalStore(
    (fn) => {
      pendengar.add(fn);
      return () => pendengar.delete(fn);
    },
    () => pantauan,
    () => KOSONG
  );
