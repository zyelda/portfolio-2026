import rough from "roughjs";
import type { Drawable, Options } from "roughjs/bin/core";
import { mulberry32 } from "./math";

const raw = rough.generator();

/*
  Isian arsir (hachure) tidak lagi digambar sebagai ratusan garis per frame.
  Saat sketsa dibuat, isian arsir diganti bentuk padat, lalu saat digambar
  bentuk itu diisi pola ubin goresan krayon. Satu fill per bentuk jauh lebih
  ringan daripada ratusan stroke tebal, dan garis tepinya tetap dari roughjs.
*/
type Hatch = { color: string; angle: number; gap: number; weight: number };

const HATCHED = new WeakMap<Drawable, Hatch>();
const SHAPES = new Set(["line", "rectangle", "ellipse", "circle", "linearPath", "polygon", "arc", "curve", "path"]);

const gen = new Proxy(raw, {
  get(target, prop) {
    const value = Reflect.get(target, prop);
    if (typeof value !== "function") return value;
    if (!SHAPES.has(String(prop))) return value.bind(target);
    return (...args: unknown[]) => {
      const last = args[args.length - 1];
      const o = last && typeof last === "object" && !Array.isArray(last) ? (last as Options) : null;
      const style = o?.fillStyle ?? "hachure";
      if (!o?.fill || (style !== "hachure" && style !== "zigzag")) return value.apply(target, args);
      const strokeWidth = o.strokeWidth ?? 1;
      const hatch: Hatch = {
        color: o.fill,
        angle: o.hachureAngle ?? -41,
        gap: o.hachureGap && o.hachureGap > 0 ? o.hachureGap : strokeWidth * 4,
        weight: o.fillWeight && o.fillWeight > 0 ? o.fillWeight : strokeWidth / 2,
      };
      const drawable = value.apply(target, [...args.slice(0, -1), { ...o, fillStyle: "solid" }]) as Drawable;
      HATCHED.set(drawable, hatch);
      return drawable;
    };
  },
}) as typeof raw;
export type Gen = typeof gen;

type Stroke = { path: Path2D; color: string; width: number; solid: boolean; hatch?: Hatch };

/*
  Setiap bentuk disimpan dalam tiga versi dengan seed berbeda. Saat gerak
  aktif, versi diganti beberapa kali per detik sehingga garis tampak
  "bernapas" seperti animasi gambar tangan (line boil).
*/
export type Sketch = Stroke[][];
export const VARIANTS = 3;

function toStrokes(drawable: Drawable): Stroke[] {
  const out: Stroke[] = [];
  const o = drawable.options;
  const hatch = HATCHED.get(drawable);

  for (const set of drawable.sets) {
    const path = new Path2D(raw.opsToPath(set));
    if (set.type === "path") {
      out.push({ path, color: o.stroke, width: o.strokeWidth, solid: false });
    } else if (set.type === "fillSketch") {
      const width = o.fillWeight > 0 ? o.fillWeight : o.strokeWidth / 2;
      out.push({ path, color: o.fill ?? o.stroke, width, solid: false });
    } else {
      out.push({ path, color: o.fill ?? "transparent", width: 0, solid: true, hatch });
    }
  }

  return out;
}

export function sketch(
  make: (g: Gen, seed: number) => Drawable | Drawable[],
  seed: number,
  variants = VARIANTS
): Sketch {
  const result: Sketch = [];
  for (let v = 0; v < variants; v++) {
    const drawn = make(gen, (seed * 7 + v * 131 + 1) % 2147483647 || 1);
    result.push((Array.isArray(drawn) ? drawn : [drawn]).flatMap(toStrokes));
  }
  return result;
}

/* Ubin arsir krayon */

type Tile = { pattern: CanvasPattern; ux: number; uy: number; nx: number; ny: number; size: number; gap: number };
type Slope = { k1: number; k2: number };
const tiles = new Map<string, Tile | null>();
const slopes = new Map<number, Slope>();
const TILE_LIMIT = 320;

/*
  Sudut arsir dibulatkan ke kemiringan rasional (k1/k2, maksimal 4) supaya
  garisnya menyambung mulus di tepi ubin, dan supaya dahan dengan sudut
  yang mirip memakai ubin yang sama.
*/
function snapSlope(deg: number): Slope {
  const cached = slopes.get(deg);
  if (cached) return cached;
  const want = Math.atan(Math.tan((deg * Math.PI) / 180));
  let best = { k1: 0, k2: 1, err: Infinity };
  for (let k2 = 0; k2 <= 4; k2++) {
    for (let k1 = -4; k1 <= 4; k1++) {
      if (k2 === 0 && k1 !== 1) continue;
      const err = Math.abs(Math.atan2(k1, k2) - want);
      if (err < best.err) best = { k1, k2, err };
    }
  }
  const slope = { k1: best.k1, k2: best.k2 };
  slopes.set(deg, slope);
  return slope;
}

function quant(v: number) {
  return Math.pow(2, Math.round(Math.log2(Math.max(1e-4, v)) * 4) / 4);
}

function makeTile(key: string, color: string, slope: Slope, gapPx: number, widthPx: number): Tile | null {
  const { k1, k2 } = slope;
  const norm = Math.hypot(k1, k2);
  const period = norm * gapPx;
  const m = Math.max(1, Math.round(Math.min(Math.max(80, period), 256) / period));
  const size = Math.max(8, Math.min(1024, Math.round(period * m)));
  const gap = size / (m * norm);
  const ux = k2 / norm;
  const uy = k1 / norm;
  const nx = -uy;
  const ny = ux;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return null;
  g.strokeStyle = color;
  g.lineCap = "round";

  let seed = 0;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) | 0;
  const rng = mulberry32(seed >>> 0 || 7);
  const reach = size * 0.75;
  const lines = Math.ceil(reach / gap) + 1;
  const center = size / 2;
  /* Goresan dikelompokkan ke empat tebal-tipis supaya satu ubin cukup empat stroke. */
  const batches = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const pad = widthPx * 2 + gap;

  for (let k = -lines; k <= lines; k++) {
    const off = k * gap;
    let s = -reach - rng() * gap * 3;
    while (s < reach) {
      const len = Math.min(size * 0.8, gap * (3 + rng() * 7));
      const ax = center + nx * off + ux * s;
      const ay = center + ny * off + uy * s;
      const bx = ax + ux * len;
      const by = ay + uy * len;
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      if (mx >= 0 && mx < size && my >= 0 && my < size) {
        const bow = (rng() - 0.5) * gap * 0.35;
        const tilt = (rng() - 0.5) * gap * 0.25;
        const path = batches[Math.floor(rng() * 4)];
        const minX = Math.min(ax, bx) - pad;
        const maxX = Math.max(ax, bx) + pad;
        const minY = Math.min(ay, by) - pad;
        const maxY = Math.max(ay, by) + pad;
        /* Salinan di ubin tetangga hanya digambar kalau goresannya melewati tepi. */
        for (let i = -1; i <= 1; i++) {
          if (minX + i * size > size || maxX + i * size < 0) continue;
          for (let j = -1; j <= 1; j++) {
            if (minY + j * size > size || maxY + j * size < 0) continue;
            const ox = i * size;
            const oy = j * size;
            path.moveTo(ax + ox - nx * tilt, ay + oy - ny * tilt);
            path.quadraticCurveTo(mx + ox + nx * bow, my + oy + ny * bow, bx + ox + nx * tilt, by + oy + ny * tilt);
          }
        }
      }
      s += len + (rng() < 0.35 ? gap * (0.25 + rng() * 0.5) : gap * 0.05);
    }
  }

  const looks = [
    [0.95, 0.84],
    [1.05, 0.9],
    [1.15, 0.96],
    [1.28, 1],
  ];
  batches.forEach((path, i) => {
    g.lineWidth = widthPx * looks[i][0];
    g.globalAlpha = looks[i][1];
    g.stroke(path);
  });

  const pattern = g.createPattern(canvas, "repeat");
  return pattern ? { pattern, ux, uy, nx, ny, size, gap } : null;
}

/*
  Batas waktu membuat ubin baru per frame. Kalau habis, bentuk diisi warna
  rata sebentar dan ubinnya dibuat di frame berikutnya, supaya gulir tidak
  tersendat saat kamera melewati banyak tingkat zoom sekaligus.
*/
let budget = Infinity;
export function resetHatchBudget(ms = 6) {
  budget = ms;
}

function hatchFill(ctx: CanvasRenderingContext2D, h: Hatch, lw: number, frame: number): CanvasPattern | string | null {
  const m = ctx.getTransform();
  const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  const slope = snapSlope(h.angle);
  /* Ubin disimpan menurut ukuran di layar. Arsir yang lebih rapat dari 2 px
     dibaca mata sebagai warna rata, jadi jaraknya ditahan di 2 px. */
  const gapPx = quant(Math.max(2, h.gap * scale));
  const widthPx = quant(Math.min(gapPx * 0.9, Math.max(0.6, h.weight * lw * scale * 1.3)));
  const key = `${h.color}|${slope.k1},${slope.k2}|${gapPx}|${widthPx}`;
  let tile = tiles.get(key);
  if (tile === undefined) {
    if (budget <= 0) return h.color;
    const started = performance.now();
    tile = makeTile(key, h.color, slope, gapPx, widthPx);
    budget -= performance.now() - started;
    if (tiles.size >= TILE_LIMIT) tiles.delete(tiles.keys().next().value as string);
  } else {
    tiles.delete(key);
  }
  tiles.set(key, tile);
  if (!tile) return null;
  /* Satu piksel ubin = k satuan lokal, sehingga jarak arsir di layar mengikuti gapPx. */
  const k = gapPx / scale / tile.gap;
  const along = frame * tile.size * 0.37;
  const side = frame * tile.gap * 0.14;
  tile.pattern.setTransform(
    new DOMMatrix([k, 0, 0, k, (tile.ux * along + tile.nx * side) * k, (tile.uy * along + tile.ny * side) * k])
  );
  return tile.pattern;
}

/* Mengisi satu bentuk dengan arsir krayon yang sama seperti daun dan batang pohon. */
export function fillHatch(ctx: CanvasRenderingContext2D, path: Path2D, hatch: Hatch, lw: number, frame: number) {
  const fill = hatchFill(ctx, hatch, lw, frame);
  if (!fill) return;
  const alpha = ctx.globalAlpha;
  if (typeof fill === "string") ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.globalAlpha = alpha;
}

export function drawSketch(
  ctx: CanvasRenderingContext2D,
  s: Sketch,
  frame: number,
  lw: number
) {
  const strokes = s[frame % s.length];
  for (const st of strokes) {
    if (st.hatch) {
      fillHatch(ctx, st.path, st.hatch, lw, frame);
      continue;
    }
    if (st.solid) {
      ctx.fillStyle = st.color;
      ctx.fill(st.path);
      continue;
    }
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.width * lw;
    ctx.stroke(st.path);
  }
}

/* Butiran lilin: titik-titik kecil yang dilubangi dari gambar supaya kertas terlihat. */
export const GRAIN_SIZE = 192;
export function grainTile() {
  const tile = document.createElement("canvas");
  tile.width = GRAIN_SIZE;
  tile.height = GRAIN_SIZE;
  const g = tile.getContext("2d");
  if (!g) return tile;
  const rng = mulberry32(31);
  for (let i = 0; i < GRAIN_SIZE * GRAIN_SIZE * 0.055; i++) {
    g.fillStyle = `rgba(0,0,0,${0.45 + rng() * 0.55})`;
    g.fillRect(rng() * GRAIN_SIZE, rng() * GRAIN_SIZE, 1 + rng() * 1.6, 0.8 + rng() * 1.1);
  }
  return tile;
}

/* Garis tangan ringan untuk bagian yang bergerak setiap frame (anggota badan, tali). */
export function wobbleLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number
) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx + nx * jitter * len, my + ny * jitter * len, x2, y2);
}

export function jitterOf(seed: number) {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 0.06;
}
