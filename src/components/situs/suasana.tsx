"use client";

import { useEffect } from "react";
import { halus, jepit } from "./gulir";

const keRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/*
  Warna dasar halaman bercampur mengikuti gulungan: selama batas dua bagian
  melintasi layar, warnanya berada di antara keduanya. Tidak ada saat di mana
  satu bagian tiba-tiba berganti menjadi bagian lain.
*/
export function Suasana() {
  useEffect(() => {
    const bagian = [...document.querySelectorAll<HTMLElement>("[data-suasana]")].map((el) => ({ el, warna: keRgb(el.dataset.suasana!) }));
    let bingkai = 0;
    const hitung = () => {
      bingkai = 0;
      const H = innerHeight;
      let campur = bagian[0]?.warna ?? [23, 25, 28];
      for (const { el, warna } of bagian.slice(1)) {
        const atas = el.getBoundingClientRect().top;
        if (atas > H) break;
        const k = halus(0, 1, jepit(1 - atas / H));
        campur = campur.map((c, i) => c + (warna[i] - c) * k);
      }
      document.documentElement.style.backgroundColor = `rgb(${campur.map(Math.round).join(" ")})`;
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
      document.documentElement.style.backgroundColor = "";
    };
  }, []);
  return null;
}
