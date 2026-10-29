"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

const ITEMS = [
  {
    year: "2023 - sekarang",
    title: "S1 Teknik Informatika, Universitas Mataram",
    detail:
      "IPK 3.61 / 4.00. Anggota di HMIF dan mengerjakan web development di luar kelas.",
  },
  {
    year: "Jan - Feb 2026",
    title: "Intern di PT Abi Group",
    detail: "Membangun website fullstack company profile.",
  },
  {
    year: "2026",
    title: "PKM GFT, insentif nasional",
    detail:
      "Gagasan Futuristik Tertulis tentang sistem pertahanan iklim berbasis nanosatelit. Saya mengerjakan konsep dan riset teknologi.",
  },
];

/*
  Jalur dibuat dari lebih sedikit titik kontrol supaya tetap bergelombang tanpa
  memaksa peramban menggambar ulang benang panjang tiap frame. Pertumbuhan
  garis memakai scaleY pada lapisan berisi path statis, jadi yang berubah hanya
  transform dan stroke-nya tetap setebal semula berkat non-scaling-stroke.
*/
const PATH =
  "M12 0 C8 96 16 168 11 262 S16 404 10 496 S15 640 12 742 S8 878 12 1000";

export function Timeline() {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionSafe();

  const { scrollYProgress } = useScroll({
    target: hostRef,
    offset: ["start 80%", "end 65%"],
  });

  const grow = useTransform(scrollYProgress, [0, 1], [0.02, 1]);

  return (
    <div ref={hostRef} className="relative [contain:paint]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[7px] w-6 -translate-x-1/2 md:left-1/2"
      >
        <svg
          viewBox="0 0 24 1000"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          fill="none"
        >
          <path
            d={PATH}
            stroke="var(--ink)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeDasharray="13 7 4 11 18 6"
            opacity="0.3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <motion.div
          className="absolute inset-0 origin-top"
          style={reduced ? { scaleY: 1 } : { scaleY: grow }}
        >
          <svg
            viewBox="0 0 24 1000"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            fill="none"
          >
            <path
              d={PATH}
              stroke="var(--clay)"
              strokeWidth="1.8"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </motion.div>
      </div>

      <ol className="space-y-12 md:space-y-16">
        {ITEMS.map((item, index) => {
          const right = index % 2 === 1;

          return (
            <li
              key={`${item.year}-${item.title}`}
              className={cn(
                "relative pl-9 md:grid md:grid-cols-2 md:gap-10 md:pl-0",
                right && "md:mt-8"
              )}
            >
              {/* Simpul: lingkaran sketsa dobel, bukan titik solid. */}
              <span
                aria-hidden="true"
                className="absolute top-1 left-[7px] flex h-6 w-6 -translate-x-1/2 items-center justify-center md:left-1/2"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="absolute inset-0 h-full w-full text-ink"
                  fill="none"
                >
                  <path
                    d="M4 12 C4 6 8 3 13 3.6 C18 4 21 8 20 13 C19 18 14 21 9 20 C5 19 3 15 4 12"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M5 13.5 C5 8 9 4.6 13.6 5 C18 5.4 20 9 19.2 13.4"
                    stroke="currentColor"
                    strokeWidth="0.7"
                    opacity="0.4"
                  />
                </svg>
                <span className="relative font-mono text-[9px] leading-none text-ink tnum">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </span>

              {/* Sambungan ke kartu: garis putus yang tidak beraturan. */}
              <svg
                aria-hidden="true"
                viewBox="0 0 56 6"
                className={cn(
                  "absolute top-[15px] hidden h-2 w-12 md:block",
                  right ? "left-1/2" : "right-1/2"
                )}
                fill="none"
              >
                <path
                  d="M1 3 C14 1.8 28 4.2 43 2.8 C48 2.3 52 3.4 55 3"
                  stroke="var(--ink)"
                  strokeWidth="1"
                  strokeDasharray="4 3 2 4"
                  opacity="0.45"
                />
              </svg>

              <div className={cn(right ? "md:col-start-2 md:pl-14" : "md:pr-14")}>
                <div
                  className={cn(
                    "relative border border-ink/30 bg-paper-warm px-4 pt-4 pb-4 shadow-print-sm",
                    index % 2 === 0 ? "-rotate-[0.4deg]" : "rotate-[0.5deg]"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -top-2 h-3.5 w-12 border border-ink/10",
                      index % 2 === 0
                        ? "left-5 -rotate-3 bg-sun/60"
                        : "right-5 rotate-2 bg-sky/70"
                    )}
                  />

                  <div className="flex items-center gap-2">
                    <p
                      className={cn(
                        "inline-block border border-ink/25 px-1.5 py-0.5 font-label text-[10px] text-clay",
                        index % 2 === 0 ? "-rotate-1 bg-paper" : "rotate-1 bg-paper"
                      )}
                    >
                      {item.year}
                    </p>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-[repeating-linear-gradient(90deg,var(--ink)_0_3px,transparent_3px_7px)] opacity-30"
                    />
                  </div>

                  <h4 className="mt-2.5 font-display text-[1.35rem] leading-snug font-semibold text-ink">
                    {item.title}
                  </h4>
                  <p className="type-detail mt-1.5 max-w-[46ch] text-ink-70">
                    {item.detail}
                  </p>

                  {/* Lubang tusuk kecil di sudut, sisa dari lembar yang disemat. */}
                  <span
                    aria-hidden="true"
                    className="absolute right-3 bottom-3 h-1.5 w-1.5 rounded-full border border-ink/40 bg-paper"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="relative mt-10 flex items-center justify-center gap-2 pl-9 md:pl-0">
        <svg
          aria-hidden="true"
          viewBox="0 0 34 18"
          className="h-5 w-8 text-ink"
          fill="none"
        >
          <path
            d="M2 3 C10 6 20 9 30 14"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M24 14.5 L31 14.6 L28 8.6"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="font-label -rotate-1 text-[10px] text-ink-70">
          berlanjut
        </span>
      </div>
    </div>
  );
}
