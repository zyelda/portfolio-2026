import { lerp, mulberry32, type Mat } from "./math";
import { INK } from "./palette";
import { fillHatch, VARIANTS } from "./sketch";

/*
  Alat gambar bersama untuk semua benda yang ukurannya mengikuti elemen HTML:
  garis yang goyah, arsir krayon, bayangan arsir, dan paku.
*/

export type InkEnv = {
  t: number;
  frame: number;
  lw: number;
  gust: number;
  live: boolean;
};

export type Pt = { x: number; y: number; free: number };

export type InkItem = {
  el: HTMLElement;
  parent: InkItem | null;
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tilt: number;
  swing: number;
  px: number;
  py: number;
  flutter: number;
  color: string;
  value: number;
  phase: number;
  jitter: Float32Array[];
  hot: number;
  angle: number;
  shear: number;
  /* Transformasi khusus yang ditulis engine, misalnya lembar buku yang dibalik. */
  mat: Mat | null;
  hidden: boolean;
  /* Berada di dalam data-late: baru terlihat setelah surat kontak keluar. */
  late: boolean;
  open: number;
  rise: number;
  /* null sampai transformasi pertama ditulis ke elemennya. */
  css: string | null;
};

export const JITTER = 256;

function edge(x0: number, y0: number, f0: number, x1: number, y1: number, f1: number, step: number): Pt[] {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  return Array.from({ length: n + 1 }, (_, i) => ({
    x: lerp(x0, x1, i / n),
    y: lerp(y0, y1, i / n),
    free: lerp(f0, f1, i / n),
  }));
}

export function ring(corners: [number, number, number?][], step = 34): Pt[][] {
  return corners.map((a, i) => {
    const b = corners[(i + 1) % corners.length];
    return edge(a[0], a[1], a[2] ?? 0, b[0], b[1], b[2] ?? 0, step);
  });
}

/* Bagian dari InkItem yang dipakai untuk menggoyang garis. */
export type Hand = Pick<InkItem, "jitter" | "flutter" | "phase">;

export function handOf(seed: number): Hand {
  return {
    flutter: 0,
    phase: (seed % 628) / 100,
    jitter: Array.from({ length: VARIANTS }, (_, v) => {
      const rng = mulberry32(seed + v * 131);
      return Float32Array.from({ length: JITTER }, () => rng() - 0.5);
    }),
  };
}

export type Pen = { item: Hand; env: InkEnv; amp: number };

function flutterOf({ item, env }: Pen, p: Pt) {
  if (!item.flutter || !p.free || !env.live) return p;
  const a = item.flutter * p.free * (0.3 + env.gust);
  return {
    x: p.x + a * Math.sin(env.t * 2.6 + p.y * 0.011 + item.phase),
    y: p.y + a * 0.7 * Math.sin(env.t * 3.3 + p.x * 0.017 + item.phase * 2),
    free: p.free,
  };
}

/* Setiap sisi digambar terpisah, jadi sudutnya sedikit meleset seperti garis yang diangkat lalu disambung. */
export function trace(pen: Pen, edges: Pt[][], variant: number, closed = true) {
  const path = new Path2D();
  const j = pen.item.jitter[variant % VARIANTS];
  let k = 0;
  edges.forEach((pts, e) => {
    const line = pts.map((p) => {
      const q = flutterOf(pen, p);
      return { x: q.x + j[k++ % JITTER] * pen.amp, y: q.y + j[k++ % JITTER] * pen.amp };
    });
    if (e === 0) path.moveTo(line[0].x, line[0].y);
    else path.lineTo(line[0].x, line[0].y);
    for (let i = 1; i < line.length - 1; i++) {
      path.quadraticCurveTo(line[i].x, line[i].y, (line[i].x + line[i + 1].x) / 2, (line[i].y + line[i + 1].y) / 2);
    }
    const last = line[line.length - 1];
    path.lineTo(last.x, last.y);
  });
  if (closed) path.closePath();
  return path;
}

export function outline(ctx: CanvasRenderingContext2D, env: InkEnv, make: (v: number) => Path2D, color: string, width: number) {
  const alpha = ctx.globalAlpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width * env.lw;
  ctx.stroke(make(env.frame));
  ctx.globalAlpha = alpha * 0.5;
  ctx.lineWidth = width * 0.6 * env.lw;
  ctx.stroke(make(env.frame + 1));
  ctx.globalAlpha = alpha;
}

export function solid(ctx: CanvasRenderingContext2D, path: Path2D, color: string) {
  ctx.fillStyle = color;
  ctx.fill(path);
}

export function scribble(ctx: CanvasRenderingContext2D, env: InkEnv, path: Path2D, color: string, gap: number, weight: number, angle: number) {
  fillHatch(ctx, path, { color, gap, weight, angle }, 1, env.frame);
}

export function hatchShadow(ctx: CanvasRenderingContext2D, env: InkEnv, path: Path2D, dx: number, dy: number) {
  ctx.save();
  ctx.translate(dx, dy);
  ctx.globalAlpha *= 0.34;
  scribble(ctx, env, path, INK.graphite, 8, 3, -48);
  ctx.restore();
}

export function nail(ctx: CanvasRenderingContext2D, pen: Pen, x: number, y: number, r = 7) {
  const j = pen.item.jitter[pen.env.frame % VARIANTS];
  const path = new Path2D();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r + j[i] * 1.8;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i) path.lineTo(px, py);
    else path.moveTo(px, py);
  }
  path.closePath();
  solid(ctx, path, "#a7a099");
  ctx.strokeStyle = INK.graphite;
  ctx.lineWidth = 2.6 * pen.env.lw;
  ctx.stroke(path);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.8 * pen.env.lw;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 0.2);
  ctx.quadraticCurveTo(x - r * 0.1, y - r * 0.6, x + r * 0.3, y - r * 0.4);
  ctx.stroke();
}
