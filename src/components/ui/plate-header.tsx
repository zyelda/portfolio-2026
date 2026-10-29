"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";

export function PlateHeader({
  plate,
  title,
  standfirst,
  tone = "light",
  className,
}: {
  plate: string;
  title: string;
  standfirst?: string;
  tone?: "light" | "dark" | "sage";
  className?: string;
}) {
  const dark = tone === "dark";
  const sage = tone === "sage";
  const reduced = useReducedMotionSafe();

  return (
    <motion.header
      className={cn("mb-[var(--space-block)]", className)}
      initial={reduced ? false : { y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: reduced ? 0 : 0.42, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn("h-2.5 w-2.5", dark ? "bg-sun" : "bg-clay")}
        />
        <p
          className={cn(
            "font-label text-[11px]",
            dark ? "text-paper/70" : sage ? "text-ink" : "text-ink-70"
          )}
        >
          {plate}
        </p>
        <span
          aria-hidden="true"
          className={cn(
            "h-px flex-1",
            dark ? "bg-paper/20" : "bg-ink/20"
          )}
        />
      </div>
      <h2
        className={cn(
          "mt-4 font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.04] font-semibold",
          dark ? "text-paper" : "text-ink"
        )}
      >
        {title}
      </h2>
      {standfirst ? (
        <p
          className={cn(
            "type-lede mt-5",
            dark ? "text-paper/75" : sage ? "text-ink" : "text-ink-70"
          )}
        >
          {standfirst}
        </p>
      ) : null}
    </motion.header>
  );
}
