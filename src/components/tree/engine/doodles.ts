import type { Drawable } from "roughjs/bin/core";
import { INK } from "./palette";
import { hash } from "./math";
import { drawSketch, sketch, type Gen, type Sketch } from "./sketch";

/* Coretan krayon dalam kotak 100 x 100: hiasan pinggir halaman dan ikon media sosial. */

const line = (color: string, width = 4.5) => ({ stroke: color, strokeWidth: width, roughness: 1.3, bowing: 1.4 });
const fill = (color: string, stroke: string = INK.graphite, angle = -40) => ({
  fill: color,
  fillStyle: "hachure" as const,
  hachureGap: 7,
  fillWeight: 5,
  hachureAngle: angle,
  stroke,
  strokeWidth: 4,
  roughness: 1.4,
});
const flat = (color: string, stroke = INK.graphite as string, width = 3.4) => ({
  fill: color,
  fillStyle: "solid" as const,
  stroke,
  strokeWidth: width,
  roughness: 1.2,
});

type Make = (g: Gen, s: number) => Drawable[];

const DOODLES: Record<string, Make> = {
  sun: (g, s) => [
    g.circle(50, 50, 40, { ...fill(INK.yellow, INK.orange), seed: s }),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return g.line(50 + Math.cos(a) * 28, 50 + Math.sin(a) * 28, 50 + Math.cos(a) * 43, 50 + Math.sin(a) * 43, {
        ...line(INK.orange, 5),
        seed: s + 1 + i,
      });
    }),
  ],
  flower: (g, s) => [
    g.curve([[50, 96], [46, 76], [52, 56]], { ...line(INK.leaf, 5), seed: s }),
    g.ellipse(64, 78, 24, 11, { ...fill(INK.leafLight, INK.leafLine), seed: s + 1 }),
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return g.circle(50 + Math.cos(a) * 18, 34 + Math.sin(a) * 18, 22, { ...fill(INK.pink, "#a92c5f"), seed: s + 2 + i });
    }),
    g.circle(50, 34, 18, { ...flat(INK.yellow, INK.orange), seed: s + 9 }),
  ],
  house: (g, s) => [
    g.rectangle(20, 46, 56, 44, { ...fill("#ffd08a", INK.graphite, 60), seed: s }),
    g.polygon([[12, 48], [48, 14], [84, 48]], { ...fill(INK.red), seed: s + 1 }),
    g.rectangle(42, 62, 16, 28, { ...flat(INK.wood), seed: s + 2 }),
    g.rectangle(26, 56, 11, 11, { ...flat("#bfe0ff"), seed: s + 3 }),
    g.curve([[68, 22], [74, 14], [68, 8], [76, 2]], { ...line(INK.pencilSoft, 3), seed: s + 4 }),
  ],
  cat: (g, s) => [
    g.polygon([[22, 40], [26, 12], [44, 28]], { ...fill(INK.orange), seed: s }),
    g.polygon([[78, 40], [74, 12], [56, 28]], { ...fill(INK.orange), seed: s + 1 }),
    g.ellipse(50, 52, 62, 54, { ...fill(INK.orange), seed: s + 2 }),
    g.circle(38, 48, 7, { ...flat(INK.graphite), seed: s + 3 }),
    g.circle(62, 48, 7, { ...flat(INK.graphite), seed: s + 4 }),
    g.curve([[40, 62], [45, 67], [50, 61], [55, 67], [60, 62]], { ...line(INK.graphite, 3.4), seed: s + 5 }),
    g.line(18, 54, 2, 50, { ...line(INK.graphite, 3), seed: s + 6 }),
    g.line(18, 61, 3, 64, { ...line(INK.graphite, 3), seed: s + 7 }),
    g.line(82, 54, 98, 50, { ...line(INK.graphite, 3), seed: s + 8 }),
    g.line(82, 61, 97, 64, { ...line(INK.graphite, 3), seed: s + 9 }),
  ],
  star: (g, s) => {
    const pts = Array.from({ length: 10 }, (_, i): [number, number] => {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 18 : 42;
      return [50 + Math.cos(a) * r, 52 + Math.sin(a) * r];
    });
    return [g.polygon(pts, { ...fill(INK.yellow, INK.orange), seed: s })];
  },
  heart: (g, s) => [
    g.path("M50 88 C 6 58, 10 18, 34 18 C 46 18, 50 30, 50 36 C 52 28, 58 16, 72 18 C 94 22, 92 60, 50 88 Z", {
      ...fill(INK.red, INK.appleDark),
      seed: s,
    }),
  ],
  tree: (g, s) => [
    g.polygon([[43, 94], [46, 56], [55, 56], [59, 94]], { ...fill(INK.bark, INK.barkDark, 80), seed: s }),
    g.ellipse(50, 38, 74, 58, { ...fill(INK.leaf, INK.leafLine), seed: s + 1 }),
    g.circle(36, 34, 11, { ...flat(INK.red, INK.appleDark), seed: s + 2 }),
    g.circle(62, 46, 11, { ...flat(INK.red, INK.appleDark), seed: s + 3 }),
    g.circle(60, 24, 10, { ...flat(INK.red, INK.appleDark), seed: s + 4 }),
  ],
  database: (g, s) => [
    g.path("M18 24 L 19 78 C 22 92, 78 92, 81 78 L 82 24", { ...fill(INK.yellow), seed: s }),
    g.curve([[19, 46], [36, 56], [64, 56], [81, 46]], { ...line(INK.graphite, 4), seed: s + 1 }),
    g.curve([[19, 64], [36, 74], [64, 74], [81, 64]], { ...line(INK.graphite, 4), seed: s + 2 }),
    g.ellipse(50, 23, 64, 24, { ...flat("#fbe48a"), seed: s + 3 }),
  ],
  arrow: (g, s) => [
    g.curve([[8, 42], [36, 58], [66, 52], [88, 50]], { ...line(INK.graphite, 5), seed: s }),
    g.line(90, 50, 70, 34, { ...line(INK.graphite, 5), seed: s + 1 }),
    g.line(90, 50, 74, 68, { ...line(INK.graphite, 5), seed: s + 2 }),
  ],
  github: (g, s) => [
    g.polygon([[22, 44], [22, 12], [44, 24]], { ...flat(INK.graphite), seed: s }),
    g.polygon([[78, 44], [78, 12], [56, 24]], { ...flat(INK.graphite), seed: s + 1 }),
    g.ellipse(50, 48, 68, 56, { ...flat(INK.graphite), seed: s + 2 }),
    g.ellipse(50, 53, 48, 32, { ...flat("#ffffff", "#ffffff"), seed: s + 3 }),
    g.ellipse(40, 52, 9, 14, { ...flat(INK.graphite), seed: s + 4 }),
    g.ellipse(60, 52, 9, 14, { ...flat(INK.graphite), seed: s + 5 }),
    g.line(42, 74, 40, 94, { ...line(INK.graphite, 8), seed: s + 6 }),
    g.line(58, 74, 60, 94, { ...line(INK.graphite, 8), seed: s + 7 }),
    g.curve([[40, 84], [28, 86], [20, 76]], { ...line(INK.graphite, 6), seed: s + 8 }),
  ],
  linkedin: (g, s) => [
    g.line(24, 44, 25, 84, { ...line("#0a5cad", 12), seed: s }),
    g.circle(25, 24, 12, { ...flat("#0a5cad", "#0a5cad"), seed: s + 1 }),
    g.line(46, 44, 46, 84, { ...line("#0a5cad", 12), seed: s + 2 }),
    g.path("M46 58 C 50 42, 78 38, 79 60 L 79 84", { ...line("#0a5cad", 12), seed: s + 3 }),
  ],
  instagram: (g, s) => [
    g.path("M28 12 L 74 12 Q 88 13 88 28 L 87 74 Q 86 88 72 88 L 28 88 Q 12 87 12 72 L 13 28 Q 14 12 28 12 Z", {
      ...line("#c42f78", 8),
      seed: s,
    }),
    g.circle(50, 51, 36, { ...line("#c42f78", 8), seed: s + 1 }),
    g.circle(71, 29, 7, { ...flat("#c42f78", "#c42f78"), seed: s + 2 }),
  ],
  tiktok: (g, s) => {
    const note = "M56 12 L 55 66 C 54 84, 24 86, 24 66 C 24 52, 38 48, 44 52 M56 14 C 58 28, 68 36, 82 36";
    return [
      g.path(note, { ...line("#19b8b3", 9), seed: s }),
      g.path("M60 15 L 59 69 C 58 87, 28 89, 28 69 C 28 55, 42 51, 48 55 M60 17 C 62 31, 72 39, 86 39", {
        ...line("#e2345a", 9),
        seed: s + 1,
      }),
      g.path("M58 13.5 L 57 67.5 C 56 85.5, 26 87.5, 26 67.5 C 26 53.5, 40 49.5, 46 53.5 M58 15.5 C 60 29.5, 70 37.5, 84 37.5", {
        ...line(INK.graphite, 9),
        seed: s + 2,
      }),
    ];
  },
  facebook: (g, s) => [
    g.path("M72 14 C 52 8, 44 20, 45 36 L 46 92", { ...line("#1b5fc4", 13), seed: s }),
    g.line(26, 48, 68, 47, { ...line("#1b5fc4", 12), seed: s + 1 }),
  ],
};

const cache = new Map<string, Sketch>();

export function drawDoodle(ctx: CanvasRenderingContext2D, name: string, frame: number, lw: number) {
  const make = DOODLES[name];
  if (!make) return;
  let art = cache.get(name);
  if (!art) {
    art = sketch(make, hash(`doodle-${name}`));
    cache.set(name, art);
  }
  drawSketch(ctx, art, frame, lw);
}
