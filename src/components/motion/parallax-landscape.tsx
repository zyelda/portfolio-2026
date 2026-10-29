"use client";

import { useId, useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

/*
  Lanskap dipecah menjadi empat lapisan HTML, bukan satu SVG dengan beberapa
  grup bergerak. Transform pada <g> di dalam SVG sering membuat peramban
  melukis ulang seluruh kanvas SVG tiap frame; satu div per lapisan bisa
  dipromosikan ke compositor dan hanya menggeser tekstur yang sudah dilukis.
  Urutan dari jauh ke dekat: matahari, awan, bukit belakang, bukit depan.
*/

type SunProps = { sunOffset?: number };

function SunLayer({ sunOffset = 0 }: SunProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      fill="none"
    >
      <defs>
        <pattern
          id={`${uid}-sun-dots`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="5" cy="5" r="1.7" fill="var(--paper)" />
        </pattern>
        <linearGradient id={`${uid}-sun-wash`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--sun)" />
          <stop offset="100%" stopColor="var(--sun)" stopOpacity="0.82" />
        </linearGradient>
      </defs>

      <circle
        cx={800 + sunOffset}
        cy="286"
        r="188"
        fill={`url(#${uid}-sun-wash)`}
      />
      <circle
        cx={800 + sunOffset}
        cy="286"
        r="188"
        fill={`url(#${uid}-sun-dots)`}
        opacity="0.55"
      />
      <circle
        cx={800 + sunOffset}
        cy="286"
        r="188"
        stroke="var(--ink)"
        strokeWidth="1.5"
        opacity="0.32"
      />
      <circle
        cx={800 + sunOffset}
        cy="286"
        r="214"
        stroke="var(--ink)"
        strokeWidth="1"
        opacity="0.16"
        strokeDasharray="2 10"
      />
    </svg>
  );
}

function CloudLayer() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      fill="none"
    >
      <defs>
        <pattern
          id={`${uid}-cloud-dots`}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="4" cy="4" r="1" fill="var(--ink)" opacity="0.35" />
        </pattern>
      </defs>

      <g stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round">
        <path
          d="M120 168 L154 157 L186 170 L226 159 L264 171 L304 161 L342 172 L380 162 L418 171 L418 206 L380 197 L342 207 L304 196 L264 206 L226 194 L186 205 L154 193 L120 203 Z"
          fill="var(--paper-warm)"
        />
        <path
          d="M142 181 L142 198 M196 182 L196 202 M258 181 L258 201 M320 182 L320 201 M376 181 L376 199"
          strokeWidth="1"
          opacity="0.32"
        />
      </g>
      <rect
        x="120"
        y="168"
        width="298"
        height="38"
        fill={`url(#${uid}-cloud-dots)`}
        opacity="0.3"
      />
      <g stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round">
        <path
          d="M1040 104 L1074 95 L1106 106 L1140 96 L1178 108 L1216 99 L1250 109 L1250 138 L1216 130 L1178 140 L1140 128 L1106 138 L1074 127 L1040 135 Z"
          fill="var(--paper-warm)"
        />
      </g>
    </svg>
  );
}

function BackRidgeLayer() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      fill="none"
    >
      <path
        d="M0 470 L180 360 L300 430 L470 330 L620 440 L780 380 L950 470 L1120 390 L1300 450 L1450 370 L1600 420 L1600 600 L0 600 Z"
        fill="var(--pine)"
        opacity="0.3"
      />
    </svg>
  );
}

function FrontRidgeLayer() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      fill="none"
    >
      <path
        d="M0 520 L140 440 L290 500 L450 410 L610 490 L760 430 L930 520 L1090 450 L1250 510 L1410 440 L1600 500 L1600 600 L0 600 Z"
        fill="var(--pine)"
        opacity="0.72"
      />
      <g stroke="var(--paper)" strokeWidth="1" opacity="0.26">
        <path d="M140 476 L230 430 L300 468" />
        <path d="M760 462 L830 428 L930 470" />
        <path d="M1250 480 L1330 450 L1410 480" />
      </g>
      <path
        d="M0 575 L200 500 L400 565 L600 495 L800 570 L1000 505 L1200 575 L1400 515 L1600 560 L1600 600 L0 600 Z"
        fill="var(--ink)"
      />
    </svg>
  );
}

function Layer({
  y,
  children,
}: {
  y?: MotionValue<number>;
  children: ReactNode;
}) {
  if (!y) {
    return <div className="absolute inset-0">{children}</div>;
  }

  return (
    <motion.div
      aria-hidden="true"
      style={{ y, willChange: "transform" }}
      className="absolute inset-0 [contain:layout_paint]"
    >
      {children}
    </motion.div>
  );
}

export function LandscapeArt({
  className,
  sunOffset = 0,
}: {
  className?: string;
  sunOffset?: number;
}) {
  return (
    <div className={cn("relative h-full w-full", className)}>
      <SunLayer sunOffset={sunOffset} />
      <CloudLayer />
      <BackRidgeLayer />
      <FrontRidgeLayer />
    </div>
  );
}

/*
  Gerak dibatasi -8px sampai -110px agar tidak memicu motion sickness.
  layoutEffect dimatikan supaya pengukuran target tidak memaksa layout sinkron
  saat hidrasi. Hanya transform yang berubah; tidak ada ukuran, filter, atau
  bayangan yang ikut dianimasikan.
*/
export function ParallaxLandscape({
  className,
  intensity = 1,
}: {
  className?: string;
  intensity?: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionSafe();

  const { scrollYProgress } = useScroll({
    target: hostRef,
    offset: ["start start", "end start"],
  });

  const sunY = useTransform(scrollYProgress, [0, 1], [0, -70 * intensity]);
  const cloudY = useTransform(scrollYProgress, [0, 1], [0, -110 * intensity]);
  const backY = useTransform(scrollYProgress, [0, 1], [0, -30 * intensity]);
  const frontY = useTransform(scrollYProgress, [0, 1], [0, -14 * intensity]);

  return (
    <div ref={hostRef} className={cn("relative h-full w-full", className)}>
      <Layer y={reduced ? undefined : sunY}>
        <SunLayer />
      </Layer>
      <Layer y={reduced ? undefined : cloudY}>
        <CloudLayer />
      </Layer>
      <Layer y={reduced ? undefined : backY}>
        <BackRidgeLayer />
      </Layer>
      <Layer y={reduced ? undefined : frontY}>
        <FrontRidgeLayer />
      </Layer>
    </div>
  );
}
