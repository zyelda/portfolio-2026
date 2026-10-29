"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

/*
  Latar Tentang memakai motif lanskap yang sama dengan hero: bulan, awan, dan
  kontur gunung. Dulu komposisi ini dibuka lewat clip-path yang terikat posisi
  scroll. Sekarang pembukaannya sekali jalan saat bagian masuk viewport, karena
  lapisan besar yang di-clip ulang setiap frame adalah biaya termahal di
  halaman ini dan tidak menambah informasi apa pun setelah terbuka.
*/
export function GrowingLandscape({ className }: { className?: string }) {
  const reduced = useReducedMotionSafe();
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <div className={className} aria-hidden="true">
      <motion.div
        className="h-full w-full"
        initial={reduced ? false : { clipPath: "inset(0 100% 0 0)" }}
        whileInView={{ clipPath: "inset(0 0% 0 0)" }}
        viewport={{ once: true, margin: "-12%" }}
        transition={{
          duration: reduced ? 0 : 1.5,
          ease: [0.2, 0.8, 0.2, 1],
        }}
      >
        <svg
          viewBox="0 0 1000 320"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
          fill="none"
        >
          <defs>
            <pattern
              id={`${uid}-moon-dots`}
              width="9"
              height="9"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="4.5" cy="4.5" r="1.5" fill="var(--paper)" />
            </pattern>
          </defs>

          <g>
            <circle cx="148" cy="92" r="56" fill="var(--sun)" opacity="0.9" />
            <circle
              cx="148"
              cy="92"
              r="56"
              fill={`url(#${uid}-moon-dots)`}
              opacity="0.5"
            />
            <circle
              cx="148"
              cy="92"
              r="56"
              stroke="var(--ink)"
              strokeWidth="1.4"
              opacity="0.45"
            />
            <path
              d="M114 72 C126 64 140 66 152 74 M124 108 C136 102 150 104 160 112 M150 52 C160 60 164 72 162 84"
              stroke="var(--ink)"
              strokeWidth="1"
              opacity="0.35"
            />
          </g>

          <g>
            <path
              d="M316 112 C338 94 362 96 376 104 C388 86 416 88 428 104 C446 96 466 104 470 118 C454 126 430 128 404 127 L334 128 C319 127 311 121 316 112 Z"
              fill="var(--sky)"
              opacity="0.55"
              stroke="var(--ink)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path
              d="M606 74 C624 60 644 62 656 70 C668 56 690 60 698 72 C714 66 728 74 730 86 C716 92 696 93 676 92 L620 93 C608 92 601 84 606 74 Z"
              stroke="var(--ink)"
              strokeWidth="1"
              opacity="0.4"
            />
            <path
              d="M812 132 C828 120 846 122 856 128 C866 116 884 120 892 130 C904 126 914 132 916 142 C904 148 886 149 870 148 L824 149 C814 148 808 141 812 132 Z"
              stroke="var(--ink)"
              strokeWidth="1"
              opacity="0.28"
            />
          </g>

          {/* Tiga lapis kontur. Garis paling belakang paling pudar. */}
          <path
            d="M-10 250 C90 226 170 246 262 224 C354 202 424 236 514 214 C604 192 688 226 778 204 C858 184 930 202 1010 190"
            stroke="var(--pine)"
            strokeWidth="1"
            strokeDasharray="9 6 3 8"
            opacity="0.22"
          />
          <path
            d="M-10 278 C104 254 190 278 286 252 C382 226 466 260 562 236 C658 212 748 246 844 222 C916 204 966 216 1010 208"
            stroke="var(--pine)"
            strokeWidth="1.3"
            opacity="0.38"
          />
          <path
            d="M-10 304 C120 280 214 302 318 276 C422 250 508 286 610 262 C712 238 802 272 900 250 C946 240 982 244 1010 240"
            stroke="var(--ink)"
            strokeWidth="1.4"
            opacity="0.5"
          />
          <path
            d="M-10 314 C116 294 218 312 322 290 C426 268 514 300 616 278 C718 256 810 286 906 266 C952 256 986 260 1010 256"
            stroke="var(--ink)"
            strokeWidth="1"
            strokeDasharray="1 6"
            opacity="0.35"
          />

          <path
            d="M0 296 L1000 296"
            stroke="var(--ink)"
            strokeWidth="1"
            strokeDasharray="1 7"
            opacity="0.25"
          />
        </svg>
      </motion.div>
    </div>
  );
}
