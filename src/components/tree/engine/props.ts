import type { Drawable } from "roughjs/bin/core";
import { INK } from "./palette";
import { mulberry32 } from "./math";
import { sketch, type Sketch } from "./sketch";
import { leafSketch } from "./ground";

/* Benda-benda kecil yang menggantung di pohon. Semua digambar sekali, lalu diputar saat angin. */

export function seatSketch(): Sketch {
  return sketch(
    (g, s) =>
      g.rectangle(-22, -3, 44, 7, {
        fill: INK.wood,
        fillStyle: "hachure",
        hachureGap: 2,
        fillWeight: 1.6,
        stroke: INK.barkDark,
        strokeWidth: 2,
        roughness: 0.8,
        seed: s,
      }),
    700
  );
}

export function nestSketch(): Sketch {
  return sketch((g, s) => {
    const rng = mulberry32(s);
    const items: Drawable[] = [
      g.ellipse(0, 0, 64, 26, {
        fill: INK.wood,
        fillStyle: "zigzag",
        hachureGap: 3,
        fillWeight: 1.6,
        hachureAngle: 10,
        stroke: INK.barkDark,
        strokeWidth: 2,
        roughness: 1.4,
        seed: s,
      }),
    ];
    for (let i = 0; i < 6; i++) {
      const x = -28 + rng() * 56;
      items.push(
        g.line(x - 8, -4 + rng() * 8, x + 8, -4 + rng() * 8, {
          stroke: INK.barkDark,
          strokeWidth: 1.4,
          roughness: 1.2,
          seed: s + i + 1,
        })
      );
    }
    return items;
  }, 710);
}

export function birdSketch(): Sketch {
  return sketch(
    (g, s) => [
      g.ellipse(0, 0, 30, 24, {
        fill: INK.blue,
        fillStyle: "hachure",
        hachureGap: 2.2,
        fillWeight: 1.6,
        hachureAngle: 30,
        stroke: INK.pencil,
        strokeWidth: 1.8,
        roughness: 0.7,
        seed: s,
      }),
      g.arc(-4, 2, 16, 12, 0.1, Math.PI - 0.1, false, {
        stroke: INK.pencil,
        strokeWidth: 1.6,
        roughness: 0.7,
        seed: s + 1,
      }),
    ],
    720
  );
}

export function kiteSketch(): Sketch {
  return sketch(
    (g, s) => [
      g.polygon(
        [
          [0, -26],
          [18, 0],
          [0, 30],
          [-18, 0],
        ],
        {
          fill: INK.purple,
          fillStyle: "hachure",
          hachureGap: 2.6,
          fillWeight: 1.8,
          hachureAngle: 45,
          stroke: INK.pencil,
          strokeWidth: 2,
          roughness: 0.8,
          seed: s,
        }
      ),
      g.polygon(
        [
          [0, -26],
          [18, 0],
          [0, 0],
        ],
        {
          fill: INK.yellow,
          fillStyle: "hachure",
          hachureGap: 2.4,
          fillWeight: 1.6,
          hachureAngle: -45,
          stroke: "none",
          roughness: 0.8,
          seed: s + 1,
        }
      ),
      g.line(0, -26, 0, 30, { stroke: INK.pencil, strokeWidth: 1.4, roughness: 0.5, seed: s + 2 }),
      g.line(-18, 0, 18, 0, { stroke: INK.pencil, strokeWidth: 1.4, roughness: 0.5, seed: s + 3 }),
    ],
    730
  );
}

export const FALL_LEAVES = [
  leafSketch(INK.leaf, INK.leafLine, 801, 15, 9),
  leafSketch(INK.leafLight, INK.leafLine, 802, 15, 9),
  leafSketch(INK.leafYellow, "#8f8320", 803, 15, 9),
  leafSketch(INK.leafOrange, "#9c4f12", 804, 15, 9),
];

export function drawMusicNote(ctx: CanvasRenderingContext2D, double: boolean, color: string, lw: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2 * lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.2, 3.8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4.4, -1.4);
  ctx.lineTo(4.4, -20);
  if (double) {
    ctx.lineTo(18, -23);
    ctx.lineTo(18, -5);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(13.6, -3.4, 5.2, 3.8, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.quadraticCurveTo(12, -16, 11, -9);
    ctx.stroke();
  }
  ctx.restore();
}

/* Buah sosial: bulat, warnanya mengikuti warna merek, dengan tangkai dan daun. */
export function fruitSketch(fill: string, line: string, seed: number, r = 18): Sketch {
  return sketch(
    (g, s) => [
      g.ellipse(0, 0, r * 2, r * 1.92, {
        fill,
        fillStyle: "hachure",
        hachureGap: 2.2,
        fillWeight: 2,
        hachureAngle: -48,
        stroke: line,
        strokeWidth: 2.2,
        roughness: 0.9,
        seed: s,
      }),
      g.line(0, -r + 2, 2, -r - 8, { stroke: INK.barkDark, strokeWidth: 2.6, roughness: 0.6, seed: s + 1 }),
      g.ellipse(9, -r - 6, 13, 6, {
        fill: INK.leaf,
        fillStyle: "solid",
        stroke: INK.leafLine,
        strokeWidth: 1.4,
        roughness: 0.7,
        seed: s + 2,
      }),
    ],
    seed
  );
}

/* Tiang kayu dari tanah sampai ketinggian h, dengan serat dan lilitan tali. */
export function postSketch(h: number, seed: number, w = 12): Sketch {
  return sketch((g, s) => {
    const rng = mulberry32(s);
    const items: Drawable[] = [
      g.rectangle(-w / 2, -h, w, h, {
        fill: INK.wood,
        fillStyle: "hachure",
        hachureGap: 2.4,
        fillWeight: 1.8,
        hachureAngle: 80,
        stroke: INK.barkDark,
        strokeWidth: 2,
        roughness: 0.9,
        seed: s,
      }),
    ];
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 2 + rng() * (w - 4);
      const y = -h * (0.15 + rng() * 0.7);
      items.push(g.line(x, y, x + (rng() - 0.5) * 2, y + 10 + rng() * 14, { stroke: INK.barkDark, strokeWidth: 1, roughness: 0.6, seed: s + 3 + i }));
    }
    return items;
  }, seed);
}

/*
  Kotak surat di atas tiang. Titik (0,0) ada di dasar tiang. Mukanya
  menghadap ke kiri, tempat anak berdiri, dan pintunya berengsel di bawah.
*/
export const MAILBOX = { postH: 64, h: 42, left: -36, right: 4, depth: 32 };

function archPoints(x0: number, x1: number, bottom: number, h: number): [number, number][] {
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const spring = bottom - h + r;
  const pts: [number, number][] = [[x0, bottom]];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (Math.PI * i) / 10;
    pts.push([cx + Math.cos(a) * r, spring + Math.sin(a) * r]);
  }
  pts.push([x1, bottom]);
  return pts;
}

export function mailboxSketches() {
  const { postH, h, left, right, depth } = MAILBOX;
  const r = (right - left) / 2;
  const cx = (left + right) / 2;
  const blue = { fillStyle: "hachure", hachureGap: 2.5, fillWeight: 2, stroke: INK.pencil, strokeWidth: 2.2, roughness: 0.9 };

  const post = sketch(
    (g, s) =>
      g.rectangle(-5, -postH, 10, postH, {
        fill: INK.wood,
        fillStyle: "hachure",
        hachureGap: 2.4,
        fillWeight: 1.8,
        hachureAngle: 80,
        stroke: INK.barkDark,
        strokeWidth: 2,
        roughness: 0.8,
        seed: s,
      }),
    801
  );
  const barrel = sketch((g, s) => {
    const top = -postH - h;
    const pts: [number, number][] = [
      [cx, top],
      [cx + depth, top - 3],
    ];
    for (let i = 1; i <= 6; i++) {
      const a = -Math.PI / 2 + (Math.PI / 2) * (i / 6);
      pts.push([cx + depth + Math.cos(a) * r, top - 3 + r + Math.sin(a) * r]);
    }
    pts.push([right + depth, -postH - 4], [cx, -postH]);
    return [
      g.polygon(pts, { ...blue, fill: "#ffffff", fillStyle: "solid", seed: s }),
      g.polygon(pts, { ...blue, fill: INK.blue, hachureAngle: -12, seed: s }),
    ];
  }, 802);
  const hole = sketch(
    (g, s) => [
      g.polygon(archPoints(left, right, -postH, h), { ...blue, fill: "#4b4540", fillStyle: "solid", seed: s }),
    ],
    803
  );
  /* Pintu digambar dengan engsel di y = 0 supaya bisa direbahkan dengan skala vertikal. */
  const door = sketch(
    (g, s) => [
      g.polygon(archPoints(left, right, 0, h), { ...blue, fill: "#8fbdf0", fillStyle: "solid", seed: s }),
      g.polygon(archPoints(left, right, 0, h), { ...blue, fill: INK.blue, hachureAngle: -40, seed: s }),
      g.circle(cx, -h * 0.72, 6, { fill: INK.yellow, fillStyle: "solid", stroke: INK.pencil, strokeWidth: 1.8, roughness: 0.6, seed: s + 1 }),
    ],
    804
  );
  return { post, barrel, hole, door };
}

/* Siput kecil yang merayap di tiang penanda jalan. */
export function snailSketch(): Sketch {
  return sketch(
    (g, s) => [
      g.path("M-9 3 Q -2 5 9 3 Q 12 2 12 -1 L 9 -2 Q 4 1 -4 0 Z", {
        fill: "#e7c58a",
        fillStyle: "solid",
        stroke: INK.pencil,
        strokeWidth: 1.4,
        roughness: 0.6,
        seed: s,
      }),
      g.circle(-2, -4, 12, {
        fill: INK.orange,
        fillStyle: "hachure",
        hachureGap: 1.6,
        fillWeight: 1.2,
        stroke: INK.pencil,
        strokeWidth: 1.6,
        roughness: 0.7,
        seed: s + 1,
      }),
      g.arc(-2, -4, 6, 6, 0, Math.PI * 1.6, false, { stroke: INK.pencil, strokeWidth: 1.2, roughness: 0.4, seed: s + 2 }),
      g.line(10, -1, 12, -7, { stroke: INK.pencil, strokeWidth: 1.2, roughness: 0.4, seed: s + 3 }),
      g.line(11, -1, 15, -6, { stroke: INK.pencil, strokeWidth: 1.2, roughness: 0.4, seed: s + 4 }),
    ],
    811
  );
}

/* Bunga kecil di kaki tiang: kelopak bulat dan batang hijau. */
export function flowerSketch(color: string, seed: number): Sketch {
  return sketch((g, s) => {
    const items: Drawable[] = [g.line(0, 0, 1, -16, { stroke: INK.grass, strokeWidth: 2, roughness: 0.6, seed: s })];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      items.push(
        g.circle(1 + Math.cos(a) * 4, -18 + Math.sin(a) * 4, 6, {
          fill: color,
          fillStyle: "solid",
          stroke: INK.pencil,
          strokeWidth: 1,
          roughness: 0.6,
          seed: s + 1 + i,
        })
      );
    }
    items.push(g.circle(1, -18, 4, { fill: INK.yellow, fillStyle: "solid", stroke: INK.pencil, strokeWidth: 1, roughness: 0.5, seed: s + 9 }));
    return items;
  }, seed);
}

/* Kertas kecil yang dibawa anak sebelum ditempel. */
export function paperSketch(seed: number, color = "#fff6b3"): Sketch {
  return sketch(
    (g, s) => [
      g.rectangle(-8, -7, 16, 14, {
        fill: color,
        fillStyle: "solid",
        stroke: INK.pencil,
        strokeWidth: 1.4,
        roughness: 0.7,
        seed: s,
      }),
    ],
    seed
  );
}
