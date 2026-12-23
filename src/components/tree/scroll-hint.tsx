"use client";

import { useEffect, useRef } from "react";

/*
  Satu-satunya teks di layar pembuka. Hilang begitu halaman mulai
  digulir, dan muncul lagi hanya kalau pengunjung kembali ke paling atas.
  Panahnya menggambar diri sekali, lalu bergeser turun tiga kali saja.
*/
export function ScrollHint() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const sync = () => {
      const hidden = window.scrollY > 8;
      node.style.opacity = hidden ? "0" : "1";
      node.style.transform = hidden ? "translateY(8px)" : "none";
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1.75rem,env(safe-area-inset-bottom))] z-20 flex justify-center transition-[opacity,transform] duration-500"
    >
      <div className="flex flex-col items-center gap-1 bg-white/92 px-4 pt-2 pb-1 text-pencil">
        <span className="font-crayon text-[20px]">gulir pelan-pelan</span>
        <svg viewBox="0 0 40 44" className="hint-draw hint-nudge h-10 w-9" fill="none">
          <path
            pathLength={1}
            d="M20 3 C 18 13, 22 22, 20 36"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            pathLength={1}
            d="M9 27 C 13 31, 17 35, 20 38 C 23 34, 27 30, 31 26"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
