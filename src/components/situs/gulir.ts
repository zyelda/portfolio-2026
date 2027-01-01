"use client";

import { useEffect, useRef, type RefObject } from "react";

export const jepit = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const halus = (a: number, b: number, n: number) => {
  const t = jepit((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* Kemajuan 0..1 dari bagian yang isinya menempel di layar selama digulir. */
export function useGulir(ref: RefObject<HTMLElement | null>, saat: (p: number) => void) {
  const panggil = useRef(saat);
  useEffect(() => {
    panggil.current = saat;
  });
  useEffect(() => {
    let bingkai = 0;
    const hitung = () => {
      bingkai = 0;
      const r = ref.current?.getBoundingClientRect();
      if (r) panggil.current(jepit(-r.top / Math.max(1, r.height - innerHeight)));
    };
    const minta = () => {
      if (!bingkai) bingkai = requestAnimationFrame(hitung);
    };
    hitung();
    addEventListener("scroll", minta, { passive: true });
    addEventListener("resize", minta);
    return () => {
      cancelAnimationFrame(bingkai);
      removeEventListener("scroll", minta);
      removeEventListener("resize", minta);
    };
  }, [ref]);
}

export function keTitik(el: HTMLElement | null, p: number) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight) + 1 });
}
