"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

/*
  Satu elemen fokus per bagian "diletakkan" seperti lembar kertas:
  bergeser 14px ke atas tanpa fade. Dipakai hanya untuk header bagian dan
  satu blok utama, bukan untuk setiap paragraf.
*/
export function PaperReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotionSafe();

  return (
    <motion.div
      className={className}
      initial={reduced ? false : { y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{
        duration: reduced ? 0 : 0.42,
        delay: reduced ? 0 : delay,
        ease: [0.2, 0.8, 0.2, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
