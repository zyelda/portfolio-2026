import { INK } from "./palette";
import {
  apply,
  easeOut,
  hash,
  mul,
  mulberry32,
  rot,
  sc,
  segment,
  tr,
  type Mat,
  type P,
} from "./math";
import { sketch, type Sketch } from "./sketch";

/*
  Pohon disusun sebagai rangka dahan. Setiap dahan digambar dalam koordinat
  lokalnya sendiri (pangkal di 0,0, menghadap ke atas), lalu ditempel ke
  induknya. Dengan begitu angin cukup memutar pangkal dahan, dan semua
  ranting serta daun di ujungnya ikut bergerak.
*/

type Sample = { x: number; y: number; h: number };

export type LimbDef = {
  id: string;
  parent: string | null;
  at: number;
  angle: number;
  length: number;
  w0: number;
  w1: number;
  curl: number;
  grow: [number, number];
  flex: number;
};

export type Limb = LimbDef & {
  index: number;
  parentIndex: number;
  depth: number;
  pts: Sample[];
  sketch: Sketch;
  phase: number;
};

type ClumpDef = {
  limb: string;
  t: number;
  dx: number;
  dy: number;
  r: number;
  layer: 0 | 1;
};

export type Clump = ClumpDef & {
  limbIndex: number;
  bloom: [number, number];
  sketch: Sketch;
  phase: number;
};

type Apple = {
  limbIndex: number;
  t: number;
  hang: number;
  clump: number;
  dx: number;
  dy: number;
  project: number;
  sketch: Sketch;
};

export type TreeModel = {
  limbs: Limb[];
  roots: Limb[];
  clumps: Clump[];
  apples: Apple[];
  byId: Record<string, number>;
};

const MAIN: LimbDef[] = [
  { id: "trunk", parent: null, at: 0, angle: 0.02, length: 460, w0: 104, w1: 60, curl: -0.06, grow: [0, 0.12], flex: 0.12 },
  { id: "left", parent: "trunk", at: 0.985, angle: -0.48, length: 390, w0: 54, w1: 24, curl: 0.14, grow: [0.08, 0.38], flex: 0.32 },
  { id: "right", parent: "trunk", at: 0.985, angle: 0.42, length: 410, w0: 56, w1: 24, curl: -0.12, grow: [0.08, 0.38], flex: 0.32 },
  { id: "top", parent: "trunk", at: 0.95, angle: 0.03, length: 440, w0: 46, w1: 15, curl: -0.04, grow: [0.14, 0.5], flex: 0.4 },
  { id: "swing", parent: "trunk", at: 0.6, angle: 1.24, length: 370, w0: 36, w1: 13, curl: -0.44, grow: [0.16, 0.46], flex: 0.5 },
  { id: "notes", parent: "trunk", at: 0.67, angle: -1.2, length: 340, w0: 33, w1: 12, curl: 0.4, grow: [0.18, 0.48], flex: 0.5 },
  { id: "signs", parent: "left", at: 0.42, angle: -0.88, length: 320, w0: 28, w1: 10, curl: 0.38, grow: [0.3, 0.62], flex: 0.65 },
  { id: "fruit", parent: "right", at: 0.45, angle: 0.86, length: 340, w0: 30, w1: 10, curl: -0.36, grow: [0.3, 0.62], flex: 0.65 },
  { id: "left2", parent: "left", at: 0.8, angle: 0.38, length: 220, w0: 22, w1: 8, curl: -0.2, grow: [0.34, 0.66], flex: 0.8 },
  { id: "left3", parent: "left", at: 1, angle: -0.36, length: 200, w0: 22, w1: 8, curl: 0.16, grow: [0.36, 0.68], flex: 0.8 },
  { id: "right2", parent: "right", at: 0.82, angle: -0.34, length: 220, w0: 22, w1: 8, curl: 0.2, grow: [0.34, 0.66], flex: 0.8 },
  { id: "right3", parent: "right", at: 1, angle: 0.36, length: 200, w0: 22, w1: 8, curl: -0.16, grow: [0.36, 0.68], flex: 0.8 },
  { id: "top2", parent: "top", at: 0.58, angle: -0.6, length: 210, w0: 18, w1: 7, curl: 0.22, grow: [0.42, 0.72], flex: 0.9 },
  { id: "top3", parent: "top", at: 0.7, angle: 0.56, length: 200, w0: 18, w1: 7, curl: -0.22, grow: [0.44, 0.74], flex: 0.9 },
  { id: "top4", parent: "top", at: 1, angle: 0.06, length: 150, w0: 14, w1: 5, curl: 0, grow: [0.46, 0.76], flex: 1 },
];

/* Akar dibuat cermin dahan: tumbuh ke bawah, lebih dulu dari dahan. */
const ROOTS: LimbDef[] = [
  { id: "r-tap", parent: null, at: 0, angle: Math.PI + 0.06, length: 240, w0: 30, w1: 5, curl: 0.18, grow: [0, 0.3], flex: 0 },
  { id: "r-l1", parent: null, at: 0, angle: Math.PI + 1.12, length: 330, w0: 30, w1: 4, curl: -0.5, grow: [0.02, 0.4], flex: 0 },
  { id: "r-l2", parent: null, at: 0, angle: Math.PI + 0.5, length: 270, w0: 24, w1: 4, curl: 0.32, grow: [0.04, 0.42], flex: 0 },
  { id: "r-r1", parent: null, at: 0, angle: Math.PI - 1.16, length: 340, w0: 30, w1: 4, curl: 0.46, grow: [0.02, 0.4], flex: 0 },
  { id: "r-r2", parent: null, at: 0, angle: Math.PI - 0.52, length: 260, w0: 24, w1: 4, curl: -0.3, grow: [0.04, 0.42], flex: 0 },
  { id: "r-l1a", parent: "r-l1", at: 0.5, angle: -0.7, length: 120, w0: 9, w1: 2, curl: 0.3, grow: [0.2, 0.5], flex: 0 },
  { id: "r-l1b", parent: "r-l1", at: 0.75, angle: 0.6, length: 90, w0: 7, w1: 2, curl: -0.2, grow: [0.25, 0.55], flex: 0 },
  { id: "r-l2a", parent: "r-l2", at: 0.55, angle: 0.7, length: 100, w0: 8, w1: 2, curl: -0.3, grow: [0.22, 0.52], flex: 0 },
  { id: "r-r1a", parent: "r-r1", at: 0.5, angle: 0.7, length: 120, w0: 9, w1: 2, curl: -0.3, grow: [0.2, 0.5], flex: 0 },
  { id: "r-r1b", parent: "r-r1", at: 0.78, angle: -0.6, length: 90, w0: 7, w1: 2, curl: 0.2, grow: [0.25, 0.55], flex: 0 },
  { id: "r-r2a", parent: "r-r2", at: 0.55, angle: -0.7, length: 100, w0: 8, w1: 2, curl: 0.3, grow: [0.22, 0.52], flex: 0 },
  { id: "r-tapa", parent: "r-tap", at: 0.6, angle: 0.8, length: 80, w0: 7, w1: 2, curl: -0.2, grow: [0.18, 0.46], flex: 0 },
];

const CLUMPS: ClumpDef[] = [
  { limb: "trunk", t: 1, dx: 0, dy: -210, r: 180, layer: 0 },
  { limb: "trunk", t: 1, dx: -190, dy: -130, r: 125, layer: 0 },
  { limb: "trunk", t: 1, dx: 190, dy: -130, r: 125, layer: 0 },
  { limb: "top", t: 1, dx: 0, dy: -50, r: 150, layer: 0 },
  { limb: "left", t: 1, dx: -40, dy: -30, r: 150, layer: 0 },
  { limb: "right", t: 1, dx: 40, dy: -30, r: 150, layer: 0 },
  { limb: "top", t: 0.5, dx: 0, dy: -10, r: 140, layer: 0 },
  { limb: "top4", t: 1, dx: 0, dy: -20, r: 112, layer: 1 },
  { limb: "top2", t: 1, dx: -20, dy: -24, r: 118, layer: 1 },
  { limb: "top3", t: 1, dx: 20, dy: -24, r: 118, layer: 1 },
  { limb: "left2", t: 1, dx: 0, dy: -22, r: 104, layer: 1 },
  { limb: "left3", t: 1, dx: -24, dy: -12, r: 114, layer: 1 },
  { limb: "right2", t: 1, dx: 0, dy: -22, r: 104, layer: 1 },
  { limb: "right3", t: 1, dx: 24, dy: -12, r: 114, layer: 1 },
  { limb: "signs", t: 1, dx: -8, dy: -58, r: 92, layer: 1 },
  { limb: "fruit", t: 1, dx: 8, dy: -62, r: 98, layer: 1 },
  { limb: "swing", t: 1, dx: 14, dy: -46, r: 74, layer: 1 },
  { limb: "notes", t: 1, dx: -14, dy: -46, r: 72, layer: 1 },
];

/* Enam apel di dahan buah mewakili enam proyek; sisanya hiasan. */
const PROJECT_APPLES = [
  { t: 0.36, hang: 16 },
  { t: 0.48, hang: 26 },
  { t: 0.6, hang: 14 },
  { t: 0.72, hang: 24 },
  { t: 0.84, hang: 15 },
  { t: 0.95, hang: 25 },
];

/* Apel disebar di semua dahan, tidak hanya di satu sisi pohon. */
const DECOR_APPLES = [
  { clumpLimb: "signs", dx: -30, dy: 18 },
  { clumpLimb: "signs", dx: 34, dy: -26 },
  { clumpLimb: "notes", dx: -18, dy: 10 },
  { clumpLimb: "swing", dx: 22, dy: 6 },
  { clumpLimb: "fruit", dx: 38, dy: -20 },
  { clumpLimb: "fruit", dx: -30, dy: 34 },
  { clumpLimb: "left3", dx: -46, dy: 26 },
  { clumpLimb: "left3", dx: 28, dy: -44 },
  { clumpLimb: "left2", dx: 10, dy: -30 },
  { clumpLimb: "top2", dx: 44, dy: 52 },
  { clumpLimb: "top4", dx: -52, dy: 34 },
  { clumpLimb: "top3", dx: -10, dy: 58 },
  { clumpLimb: "right2", dx: 30, dy: 26 },
  { clumpLimb: "right3", dx: 48, dy: 30 },
  { clumpLimb: "right3", dx: 6, dy: -52 },
  { clumpLimb: "right", dx: 66, dy: 60 },
];

function centerline(length: number, curl: number): Sample[] {
  const n = 12;
  const ds = length / n;
  const pts: Sample[] = [{ x: 0, y: 0, h: 0 }];
  let x = 0;
  let y = 0;
  for (let i = 1; i <= n; i++) {
    const mid = curl * ((i - 0.5) / n);
    x += Math.sin(mid) * ds;
    y -= Math.cos(mid) * ds;
    pts.push({ x, y, h: curl * (i / n) });
  }
  return pts;
}

function pointAt(pts: Sample[], t: number): Sample {
  const f = Math.min(1, Math.max(0, t)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const u = f - i;
  const a = pts[i];
  const b = pts[i + 1];
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, h: a.h + (b.h - a.h) * u };
}

function widthAt(def: LimbDef, t: number) {
  const w = def.w0 + (def.w1 - def.w0) * t;
  return def.id === "trunk" ? w * (1 + 0.6 * Math.pow(1 - t, 6)) : w;
}

function limbSketch(def: LimbDef, pts: Sample[], seed: number, isRoot: boolean): Sketch {
  const fill = isRoot ? INK.root : INK.bark;
  const line = isRoot ? INK.rootDark : INK.barkDark;
  const n = pts.length - 1;
  const left: [number, number][] = [];
  const right: [number, number][] = [];

  pts.forEach((p, i) => {
    const w = widthAt(def, i / n) / 2;
    left.push([p.x - Math.cos(p.h) * w, p.y - Math.sin(p.h) * w]);
    right.push([p.x + Math.cos(p.h) * w, p.y + Math.sin(p.h) * w]);
  });

  const end = pts[n];
  const tip: [number, number] = [
    end.x + Math.sin(end.h) * def.w1 * 0.45,
    end.y - Math.cos(end.h) * def.w1 * 0.45,
  ];

  if (def.w0 < 16) {
    const center = pts.map((p) => [p.x, p.y] as [number, number]);
    return sketch(
      (g, s) =>
        g.curve(center, {
          stroke: line,
          strokeWidth: Math.max(2.2, def.w0 * 0.45),
          roughness: 0.8,
          bowing: 0.5,
          seed: s,
        }),
      seed
    );
  }

  const polygon = [...left, tip, ...[...right].reverse()];
  const rightUp = [...right, tip];
  const leftUp = [...left, tip];

  return sketch((g, s) => {
    const rng = mulberry32(s);
    const items = [
      g.polygon(polygon, {
        fill,
        fillStyle: "hachure",
        hachureAngle: isRoot ? 10 + rng() * 30 : 64 + rng() * 26,
        hachureGap: def.w0 > 70 ? 5.2 : 4.2,
        fillWeight: def.w0 > 70 ? 2.6 : 2,
        stroke: "none",
        roughness: 1.3,
        seed: s,
      }),
      g.curve(leftUp, { stroke: line, strokeWidth: 2.4, roughness: 0.9, seed: s + 3 }),
      g.curve(rightUp, { stroke: line, strokeWidth: 2.4, roughness: 0.9, seed: s + 5 }),
    ];

    if (!isRoot && def.w0 >= 40) {
      const marks = def.w0 > 80 ? 8 : 3;
      for (let k = 0; k < marks; k++) {
        const t = 0.12 + rng() * 0.78;
        const p = pointAt(pts, t);
        const across = (rng() - 0.5) * widthAt(def, t) * 0.55;
        const len = 12 + rng() * 22;
        const x = p.x + Math.cos(p.h) * across;
        const y = p.y + Math.sin(p.h) * across;
        items.push(
          g.curve(
            [
              [x, y],
              [x + 2.5, y - len * 0.5],
              [x - 1, y - len],
            ],
            { stroke: line, strokeWidth: 1.6, roughness: 1, seed: s + 11 + k }
          )
        );
      }
    }

    if (def.id === "trunk") {
      /* Lubang kayu: detail yang hampir selalu muncul di gambar pohon anak. */
      items.push(
        g.ellipse(-14, -250, 22, 30, {
          fill: INK.barkDark,
          fillStyle: "solid",
          stroke: line,
          strokeWidth: 2.2,
          roughness: 1,
          seed: s + 21,
        }),
        g.arc(-14, -250, 34, 42, Math.PI * 0.9, Math.PI * 2.1, false, {
          stroke: line,
          strokeWidth: 1.8,
          roughness: 1.1,
          seed: s + 23,
        })
      );
    }

    return items;
  }, seed);
}

function cloudPoints(r: number, rng: () => number): [number, number][] {
  const n = 30;
  const bumps = 5 + Math.floor(rng() * 3);
  const phase = rng() * Math.PI * 2;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.84 + 0.16 * Math.abs(Math.sin((bumps * a) / 2 + phase)) + (rng() - 0.5) * 0.04);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.9]);
  }
  return pts;
}

function clumpSketch(def: ClumpDef, seed: number): Sketch {
  const back = def.layer === 0;
  return sketch((g, s) => {
    const shapeRng = mulberry32(seed);
    const pts = cloudPoints(def.r, shapeRng);
    const glow = cloudPoints(def.r * 0.52, shapeRng).map(
      ([x, y]) => [x - def.r * 0.24, y - def.r * 0.26] as [number, number]
    );
    const rng = mulberry32(s);
    const leaves: ReturnType<typeof g.arc>[] = [];
    for (let k = 0; k < 7; k++) {
      const a = rng() * Math.PI * 2;
      const d = def.r * (0.2 + rng() * 0.55);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d * 0.9;
      leaves.push(
        g.arc(x, y, 16, 12, Math.PI * 0.1, Math.PI * 0.9, false, {
          stroke: back ? INK.leafLine : INK.leafDeep,
          strokeWidth: 1.8,
          roughness: 0.8,
          seed: s + 40 + k,
        })
      );
    }

    return [
      g.polygon(pts, {
        fill: back ? INK.leafDeep : INK.leaf,
        fillStyle: "hachure",
        hachureAngle: -40 + rng() * 40,
        hachureGap: 6.2,
        fillWeight: 3,
        stroke: "none",
        roughness: 1.4,
        seed: s,
      }),
      g.polygon(glow, {
        fill: back ? INK.leaf : INK.leafLight,
        fillStyle: "zigzag",
        hachureAngle: 20 + rng() * 30,
        hachureGap: 8,
        fillWeight: 2.4,
        stroke: "none",
        roughness: 1.2,
        seed: s + 7,
      }),
      ...leaves,
      g.curve([...pts, pts[0], pts[1]], {
        stroke: INK.leafLine,
        strokeWidth: 2.6,
        roughness: 1.1,
        seed: s + 9,
      }),
    ];
  }, seed);
}

function appleSketch(seed: number, ripe = true): Sketch {
  const fill = ripe ? INK.apple : INK.leafLight;
  const line = ripe ? INK.appleDark : INK.leafLine;
  return sketch(
    (g, s) => [
      g.circle(0, 0, 24, {
        fill,
        fillStyle: "hachure",
        hachureGap: 2.3,
        fillWeight: 1.8,
        hachureAngle: -50,
        stroke: line,
        strokeWidth: 2,
        roughness: 0.9,
        seed: s,
      }),
      g.line(0, -11, 2, -19, { stroke: INK.barkDark, strokeWidth: 2.4, roughness: 0.6, seed: s + 1 }),
      g.ellipse(7, -17, 10, 5, {
        fill: INK.leaf,
        fillStyle: "solid",
        stroke: INK.leafLine,
        strokeWidth: 1.4,
        roughness: 0.7,
        seed: s + 2,
      }),
      g.arc(-4, -4, 9, 9, Math.PI * 1.05, Math.PI * 1.55, false, {
        stroke: "#ffffff",
        strokeWidth: 2,
        roughness: 0.4,
        seed: s + 3,
      }),
    ],
    seed
  );
}

function withTwigs(defs: LimbDef[]) {
  const rng = mulberry32(4242);
  const heading: Record<string, number> = {};
  const curlOf: Record<string, number> = {};
  const out: LimbDef[] = [];

  for (const d of defs) {
    const base = d.parent ? heading[d.parent] + curlOf[d.parent] * d.at + d.angle : d.angle;
    heading[d.id] = base;
    curlOf[d.id] = d.curl;
    out.push(d);
  }

  for (const d of defs) {
    if (d.id === "trunk") continue;
    const count = d.w0 > 26 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const t = 0.36 + rng() * 0.5;
      const h = heading[d.id] + curlOf[d.id] * t;
      const upward = Math.abs(h) < 0.3 ? (k % 2 === 0 ? 1 : -1) : -Math.sign(h);
      const angle = upward * (0.4 + rng() * 0.45);
      out.push({
        id: `${d.id}-tw${k}`,
        parent: d.id,
        at: t,
        angle,
        length: 70 + rng() * 60,
        w0: Math.min(12, d.w1 + 3),
        w1: 3,
        curl: -upward * 0.2,
        grow: [Math.min(0.9, d.grow[1] - 0.06), Math.min(1, d.grow[1] + 0.2)],
        flex: d.flex + 0.3,
      });
    }
  }

  return out;
}

function buildLimbs(defs: LimbDef[], isRoot: boolean): Limb[] {
  const index: Record<string, number> = {};
  return defs.map((def, i) => {
    index[def.id] = i;
    const parentIndex = def.parent ? index[def.parent] : -1;
    const pts = centerline(def.length, def.curl);
    const seed = hash(def.id);
    return {
      ...def,
      index: i,
      parentIndex,
      depth: 0,
      pts,
      sketch: limbSketch(def, pts, seed, isRoot),
      phase: (seed % 997) / 997,
    };
  });
}

export function buildTree(): TreeModel {
  const limbs = buildLimbs(withTwigs(MAIN), false);
  limbs.forEach((limb) => {
    limb.depth = limb.parentIndex < 0 ? 0 : limbs[limb.parentIndex].depth + 1;
  });
  const byId: Record<string, number> = {};
  limbs.forEach((limb) => (byId[limb.id] = limb.index));

  const roots = buildLimbs(ROOTS, true);

  const clumps: Clump[] = CLUMPS.map((def, i) => {
    const limb = limbs[byId[def.limb]];
    const start = Math.min(0.86, limb.grow[1] - 0.04 + (def.layer === 0 ? 0 : 0.06));
    return {
      ...def,
      limbIndex: limb.index,
      bloom: [start, Math.min(1, start + 0.2)] as [number, number],
      sketch: clumpSketch(def, hash(`clump-${i}`)),
      phase: (i * 0.37) % 1,
    };
  });

  const fruit = byId.fruit;
  const apples: Apple[] = PROJECT_APPLES.map((a, i) => ({
    limbIndex: fruit,
    t: a.t,
    hang: a.hang,
    clump: -1,
    dx: 0,
    dy: 0,
    project: i,
    sketch: appleSketch(hash(`apple-${i}`)),
  }));

  DECOR_APPLES.forEach((a, i) => {
    const clump = clumps.findIndex((c) => c.limb === a.clumpLimb);
    apples.push({
      limbIndex: clumps[clump].limbIndex,
      t: 1,
      hang: 0,
      clump,
      dx: a.dx,
      dy: a.dy,
      project: -1,
      sketch: appleSketch(hash(`decor-${i}`)),
    });
  });

  return { limbs, roots, clumps, apples, byId };
}

function growOf(limb: LimbDef, g: number) {
  return easeOut(segment(g, limb.grow[0], limb.grow[1]));
}

export function poseLimbs(
  limbs: Limb[],
  base: Mat,
  g: number,
  swayOf: (limb: Limb) => number,
  mats: Mat[],
  eff: number[]
) {
  for (const limb of limbs) {
    const grown = growOf(limb, g);
    const sway = swayOf(limb);
    if (limb.parentIndex < 0) {
      mats[limb.index] = mul(base, mul(rot(limb.angle + sway), sc(grown)));
      eff[limb.index] = grown;
    } else {
      const parent = limbs[limb.parentIndex];
      const p = pointAt(parent.pts, limb.at);
      mats[limb.index] = mul(
        mats[parent.index],
        mul(tr(p.x, p.y), mul(rot(p.h + limb.angle + sway), sc(grown)))
      );
      eff[limb.index] = grown * eff[parent.index];
    }
  }
}

export function limbPoint(limbs: Limb[], mats: Mat[], index: number, t: number): P & { h: number } {
  const limb = limbs[index];
  const p = pointAt(limb.pts, t);
  const m = mats[index];
  const w = apply(m, p.x, p.y);
  return { ...w, h: Math.atan2(m[1], m[0]) + p.h };
}

export function clumpCenter(model: TreeModel, mats: Mat[], clump: Clump, size: number): P {
  const p = limbPoint(model.limbs, mats, clump.limbIndex, clump.t);
  return { x: p.x + clump.dx * size, y: p.y + clump.dy * size };
}
