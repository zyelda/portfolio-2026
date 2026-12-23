"use client";

import { scrollToBeat } from "./bus";

/* Tautan pertama untuk pengguna keyboard: langsung ke buku, melewati pohon yang tumbuh. */
export function SkipLink() {
  return (
    <a
      id="lewati"
      href="#buku-nama"
      onClick={(event) => {
        event.preventDefault();
        scrollToBeat("book");
        document.getElementById("buku-nama")?.focus({ preventScroll: true });
      }}
      className="sketch-pill font-crayon sr-only bg-white px-5 py-3 text-[20px] text-graphite focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-5 focus:py-3"
    >
      Lewati gambar pembuka
    </a>
  );
}
