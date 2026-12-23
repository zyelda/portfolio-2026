import { INK } from "./palette";
import { mulberry32 } from "./math";
import { sketch, VARIANTS, type Sketch } from "./sketch";

/* Garis tanah, rumput, dan daun lepas. Tanahnya putih: tidak ada petak cokelat, biji, atau akar. */

export function groundLineSketch(): Sketch {
  return sketch((g, s) => {
    const rng = mulberry32(s);
    const items = [];
    /* Garis tanah dibuat dari potongan panjang yang saling menumpuk, supaya
       tetap menyambung saat kamera mendekat ke biji. */
    for (let x = -3000; x < 3000; x += 600) {
      const pts: [number, number][] = [];
      for (let k = 0; k <= 12; k++) pts.push([x - 20 + k * 53.3, (rng() - 0.5) * 0.9]);
      items.push(
        g.curve(pts, {
          stroke: INK.pencil,
          strokeWidth: 2.6,
          roughness: 0.5,
          bowing: 0.2,
          disableMultiStroke: true,
          seed: s + x + 3000,
        })
      );
    }
    return items;
  }, 13);
}

/* Rumput dibuat satu Path2D besar per versi: ratusan helai cukup satu goresan. */
export function grassPaths(): Path2D[] {
  const out: Path2D[] = [];
  for (let v = 0; v < VARIANTS; v++) {
    const rng = mulberry32(300 + v);
    const layout = mulberry32(300);
    const path = new Path2D();
    let x = -1800;
    while (x < 1800) {
      const near = Math.abs(x) < 700;
      x += near ? 12 + layout() * 20 : 26 + layout() * 40;
      if (Math.abs(x) < 26) continue;
      const blades = 2 + Math.floor(layout() * 2);
      const h = (near ? 9 : 6) + layout() * 8;
      for (let b = 0; b < blades; b++) {
        const bx = x + (b - blades / 2) * 3.4;
        const lean = (b - (blades - 1) / 2) * 3 + (rng() - 0.5) * 1.6;
        path.moveTo(bx, 0.5);
        path.quadraticCurveTo(bx + lean * 0.3, -h * 0.55, bx + lean, -h * (0.8 + layout() * 0.3));
      }
    }
    out.push(path);
  }
  return out;
}

function leafPoints(length: number, width: number): [number, number][] {
  const pts: [number, number][] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([Math.sin(Math.PI * t) * width * 0.5, -t * length]);
  }
  for (let i = n - 1; i > 0; i--) {
    const t = i / n;
    pts.push([-Math.sin(Math.PI * t) * width * 0.5, -t * length]);
  }
  return pts;
}

export function leafSketch(color: string, line: string, seed: number, length = 26, width = 15): Sketch {
  const pts = leafPoints(length, width);
  return sketch(
    (g, s) => [
      g.polygon(pts, {
        fill: color,
        fillStyle: "hachure",
        hachureGap: 2.3,
        fillWeight: 1.5,
        hachureAngle: 60,
        stroke: line,
        strokeWidth: 1.6,
        roughness: 0.7,
        seed: s,
      }),
      g.line(0, -2, 0, -length * 0.8, { stroke: line, strokeWidth: 1.1, roughness: 0.5, seed: s + 1 }),
    ],
    seed
  );
}
