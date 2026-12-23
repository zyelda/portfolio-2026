"use client";

import { cn } from "@/lib/utils";
import { setScene, useSceneValue } from "./scene-store";

const BLADES = ["#e2342f", "#f5c518", "#3b82d6", "#3f9e4c"];

/*
  Tombol jeda dalam bentuk kincir kertas. Kincir muncul bersama angin
  pertama dan berputar selama angin bertiup. Menekannya menghentikan
  semua gerak yang berjalan sendiri: angin, daun jatuh, ayunan, dan
  anak-anak. Gulir tetap menggerakkan kamera.
*/
export function Pinwheel() {
  const windOn = useSceneValue("windOn");
  const paused = useSceneValue("paused");
  const label = paused ? "Tiupkan angin lagi" : "Hentikan angin";

  return (
    <button
      type="button"
      onClick={() => setScene({ paused: !paused })}
      aria-label={label}
      inert={!windOn}
      className={cn(
        "group fixed bottom-3 left-3 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-white/85 transition-opacity duration-500 sm:bottom-5 sm:left-5",
        windOn ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <svg viewBox="-24 -24 48 64" className="h-12 w-10 overflow-visible" aria-hidden="true">
        <path d="M-1 2 C 1 14, -1 26, 1 38 M1.6 3 C 2.4 16, 0.6 27, 2.4 37" stroke="#8a6141" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <g className={paused ? undefined : "pinwheel-spin"} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {BLADES.map((color, i) => (
            <g key={color} transform={`rotate(${i * 90 + (i % 2 ? 3 : -2)})`}>
              <path d="M0 0 L0.6 -19 C 9 -17.6, 13.6 -9.4, 13 -1 Z" fill="#fff" />
              <path d="M1.4 -15.6 L4.6 -16 M1.6 -12 L8.6 -14 M1.6 -8.4 L11 -11.4 M2 -5 L12 -7.8 M3 -2.4 L12 -4.4" stroke={color} strokeWidth="2.9" />
              <path d="M0 0 L0.6 -19 C 9 -17.6, 13.6 -9.4, 13 -1 L-0.6 0.4 M0.4 -19.6 C 10.4 -17, 14.2 -8.4, 12.6 -0.4" stroke="#2b2724" strokeWidth="1.5" />
            </g>
          ))}
          <path d="M2.4 0 C 2.4 3, -2.4 3, -2.4 0 C -2.4 -3, 2.6 -3, 2.2 0.6" fill="#fff" stroke="#2b2724" strokeWidth="1.5" />
        </g>
      </svg>
      <span
        aria-hidden="true"
        className="font-crayon pointer-events-none absolute left-full ml-1 bg-white px-3 py-1 text-[19px] whitespace-nowrap text-graphite opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {label}
      </span>
    </button>
  );
}
