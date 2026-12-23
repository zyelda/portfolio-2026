"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { drawInk, mendPicture, poseInk, readInk, styleInk, type InkEnv, type InkItem } from "./engine/ink";
import { grainTile, GRAIN_SIZE, resetHatchBudget } from "./engine/sketch";

const PAD = 26;
const LIVELY_MS = 4000;
/* Kelebihan kanvas di atas dan bawah layar, supaya menggulir sedikit tidak perlu menggambar ulang. */
const MARGIN = 420;

/*
  Kertas gambar untuk halaman biasa: satu kanvas di belakang isi yang
  menggambar semua elemen data-ink di dalamnya, dengan krayon yang sama
  seperti halaman depan. Garisnya hanya bergoyang beberapa detik setelah
  ada gerakan penunjuk atau ketikan, supaya tidak ada gerak tanpa henti.
  Tinggi kanvas dibatasi setinggi layar dan ikut pindah saat halaman panjang
  digulir, karena peramban ponsel menolak kanvas yang terlalu besar.
*/
export function InkSurface({ className, backed = false, children }: { className?: string; backed?: boolean; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;
    const grain = ctx.createPattern(grainTile(), "repeat");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let items: InkItem[] = [];
    let stale = true;
    let dirty = true;
    let lively = performance.now() + LIVELY_MS;
    let last = 0;
    let raf = 0;
    let top = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const live = !still.matches && now < lively && !document.hidden;
      if (!dirty && !(live && now - last > 40)) return;
      last = now;
      dirty = false;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = root.offsetWidth + PAD * 2;
      const full = root.offsetHeight + PAD * 2;
      const h = Math.min(full, window.innerHeight + MARGIN * 2);
      const seen = -root.getBoundingClientRect().top + PAD;
      if (seen < top || seen + window.innerHeight > top + h) top = seen - MARGIN;
      top = Math.round(Math.max(0, Math.min(full - h, top)));
      canvas.style.top = `${top - PAD}px`;
      if (stale) {
        stale = false;
        items = readInk(root, items);
      }
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      const y0 = top - PAD - 40;
      const y1 = top + h + 40;
      const env: InkEnv = {
        t: now / 1000,
        frame: live ? Math.floor(now / 170) % 3 : 0,
        lw: 0.86,
        gust: 0.15,
        live,
      };
      resetHatchBudget(30);
      const base = () => ctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, (PAD - top) * dpr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const item of items) poseInk(item, env);
      for (const item of items) {
        if (item.y > y1 || item.y + item.h < y0) continue;
        base();
        ctx.globalAlpha = 1;
        drawInk(ctx, item, env);
        styleInk(item);
      }
      if (grain) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "destination-out";
        grain.setTransform(new DOMMatrix().translate(0, -((top * dpr) % GRAIN_SIZE)));
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "destination-over";
        ctx.globalAlpha = 1;
        for (const item of items) {
          if (item.kind !== "picture" || item.y > y1 || item.y + item.h < y0) continue;
          base();
          mendPicture(ctx, item, env);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      root.dataset.boil = String(env.frame);
    };

    const measure = () => {
      stale = true;
      dirty = true;
    };
    const wake = () => {
      dirty = true;
      lively = performance.now() + LIVELY_MS;
    };
    const redraw = () => {
      dirty = true;
    };
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    const changes = new MutationObserver(measure);
    changes.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-ink", "data-tilt", "data-value", "data-color", "data-soft", "class", "src", "disabled"],
    });
    const wakes = ["pointerover", "pointerdown", "pointerup", "keydown", "focusin", "focusout"] as const;
    for (const name of wakes) root.addEventListener(name, wake);
    root.addEventListener("load", measure, true);
    root.addEventListener("loadeddata", measure, true);
    window.addEventListener("scroll", redraw, { passive: true });
    document.fonts?.ready.then(measure);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      changes.disconnect();
      for (const name of wakes) root.removeEventListener(name, wake);
      root.removeEventListener("load", measure, true);
      root.removeEventListener("loadeddata", measure, true);
      window.removeEventListener("scroll", redraw);
    };
  }, []);

  return (
    <div ref={rootRef} className={cn("relative isolate", className)}>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute -z-10 max-w-none" style={{ left: -PAD, top: -PAD }} />
      {/* Alas putih supaya lubang butiran krayon tidak memperlihatkan gambar di belakang dialog. */}
      {backed ? <div aria-hidden="true" className="absolute inset-[5px] -z-20 bg-white" /> : null}
      {children}
    </div>
  );
}
