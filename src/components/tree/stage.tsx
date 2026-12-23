"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion-safe";
import type { TreeEngine } from "./engine/engine";
import { connectEngine } from "./bus";
import { scene, setScene } from "./scene-store";

/*
  Panggung halaman: satu kanvas tetap untuk gambar, satu ruang kosong yang
  tinggi supaya halaman bisa digulir, dan satu lapisan tetap tempat semua
  papan isi berada. Posisi gulir tidak menggeser papan secara langsung;
  engine yang menerjemahkannya menjadi gerak kamera, lalu memindahkan
  kanvas dan papan bersama-sama dalam frame yang sama.
*/
export function Stage({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<TreeEngine | null>(null);
  const reduced = useReducedMotionSafe();

  useEffect(() => {
    setScene({ reduced });
    engineRef.current?.invalidate();
  }, [reduced]);

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => engineRef.current?.resize());
    };

    import("./engine/engine").then(({ TreeEngine }) => {
      const canvas = canvasRef.current;
      const spacer = spacerRef.current;
      if (cancelled || !canvas || !spacer) return;
      const engine = new TreeEngine(canvas, spacer, scene, {
        onWind: (on) => setScene({ windOn: on }),
        onBeat: (beat) => setScene({ beat }),
        onReady: () => setScene({ ready: true }),
      });
      engineRef.current = engine;
      connectEngine({
        registerBoard: (id, el) => engine.registerBoard(id, el),
        unregisterBoard: (id) => engine.unregisterBoard(id),
        scrollToBeat: (id, which) => engine.scrollToBeat(id, which),
      });
      engine.start();
      document.fonts?.ready.then(() => engine.invalidate());
    });

    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      connectEngine(null);
      engineRef.current?.destroy();
      engineRef.current = null;
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] w-full"
      />
      <div ref={spacerRef} aria-hidden="true" className="stage-spacer relative h-[2600svh]" />
      <div className="world-layer">{children}</div>
    </>
  );
}
