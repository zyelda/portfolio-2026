"use client";

import { Board } from "../board";
import { scrollToBeat } from "../bus";
import { btn } from "../ui";

/* Ada di bawah garis tanah dan baru muncul saat kamera mundur melihat seluruh gambar. */
export function EndBoard() {
  return (
    <Board id="end" beat="end" as="footer" className="w-[260px]">
      <button
        type="button"
        onClick={() => {
          scrollToBeat("intro");
          document.getElementById("lewati")?.focus({ preventScroll: true });
        }}
        data-ink="button"
        className={`${btn} min-h-14 w-full`}
      >
        Kembali ke awal
      </button>
    </Board>
  );
}
