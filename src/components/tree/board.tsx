"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { registerBoard, unregisterBoard } from "./bus";
import type { BeatId } from "./timeline";

/*
  Satu papan isi di dunia gambar. Ukuran yang ditulis di sini adalah ukuran
  aslinya dalam piksel; engine menskalakan dan memindahkannya mengikuti
  kamera. Saat kamera berhenti di depan papan, papan tampil di ukuran ini.
*/
export function Board({
  id,
  beat,
  as: Tag = "div",
  className,
  style,
  label,
  labelledBy,
  children,
}: {
  id: string;
  beat: BeatId;
  as?: "div" | "section" | "article" | "header" | "footer";
  className?: string;
  style?: CSSProperties;
  label?: string;
  labelledBy?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    registerBoard(id, el);
    return () => unregisterBoard(id);
  }, [id]);

  return (
    <Tag
      ref={ref as never}
      data-board={id}
      data-beat={beat}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={cn("world-board", className)}
      style={style}
    >
      {children}
    </Tag>
  );
}
