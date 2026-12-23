import type { Drawable } from "roughjs/bin/core";
import { INK } from "./palette";
import { hash, type P } from "./math";
import { drawSketch, jitterOf, sketch, wobbleLine, type Sketch } from "./sketch";

/*
  Orang digambar seperti gambar anak usia 6 sampai 8 tahun: kepala besar,
  badan berupa segitiga (rok) atau kotak (kaos), tangan dan kaki berupa
  garis, jari seperti garpu kecil. Proporsinya sengaja tidak realistis.
  Penelitian gambar anak mencatat kepala tetap jauh lebih besar dari
  proporsi orang dewasa bahkan setelah badan mulai digambar.
*/

export type Look = {
  kind: "girl" | "boy" | "adult";
  shirt: string;
  pants: string;
  hair: string;
  hairStyle: "pigtails" | "spiky" | "bob" | "short";
  height: number;
  bow?: string;
};

type Proportion = {
  hip: number;
  shoulder: number;
  headY: number;
  headR: number;
  leg: number;
  arm: number;
  shoulderW: number;
  hipW: number;
};

const KID: Proportion = { hip: 34, shoulder: 60, headY: 81, headR: 18, leg: 34, arm: 25, shoulderW: 6, hipW: 4 };
const ADULT: Proportion = { hip: 50, shoulder: 85, headY: 100, headR: 13.5, leg: 50, arm: 34, shoulderW: 8, hipW: 5 };

export type Figure = {
  look: Look;
  p: Proportion;
  unit: number;
  head: Sketch;
  body: Sketch;
  hair: Sketch;
};

function capPolygon(r: number, from: number, to: number, hairline: number): [number, number][] {
  const pts: [number, number][] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    pts.push([Math.cos(a) * (r + 2), Math.sin(a) * (r + 2)]);
  }
  for (let i = n; i >= 0; i--) {
    const a = from + ((to - from) * i) / n;
    const x = Math.cos(a) * r * 0.92;
    const sag = Math.sin(Math.PI * (i / n)) * r * 0.18;
    pts.push([x, hairline + sag]);
  }
  return pts;
}

export function makeFigure(look: Look): Figure {
  const p = look.kind === "adult" ? ADULT : KID;
  const unit = look.height / (p.headY + p.headR);
  const seed = hash(`${look.kind}-${look.shirt}-${look.hair}`);
  const torso = p.shoulder - p.hip;
  const r = p.headR;

  const head = sketch(
    (g, s) =>
      g.circle(0, 0, r * 2, {
        fill: "#ffffff",
        fillStyle: "solid",
        stroke: INK.pencil,
        strokeWidth: 2.3,
        roughness: 0.7,
        seed: s,
      }),
    seed
  );

  const body = sketch((g, s) => {
    const fill = {
      fillStyle: "hachure",
      hachureGap: 2.6,
      fillWeight: 1.7,
      stroke: INK.pencil,
      strokeWidth: 2,
      roughness: 0.8,
    };
    if (look.kind === "girl") {
      return g.polygon(
        [
          [-6, -torso - 2],
          [6, -torso - 2],
          [17, 5],
          [-17, 5],
        ],
        { ...fill, fill: look.shirt, hachureAngle: -60, seed: s }
      );
    }
    if (look.kind === "boy") {
      return [
        g.polygon(
          [
            [-10, -torso - 2],
            [10, -torso - 2],
            [10, -6],
            [-10, -6],
          ],
          { ...fill, fill: look.shirt, hachureAngle: 50, seed: s }
        ),
        g.polygon(
          [
            [-10, -6],
            [10, -6],
            [11, 5],
            [1.5, 5],
            [0, -1],
            [-1.5, 5],
            [-11, 5],
          ],
          { ...fill, fill: look.pants, hachureAngle: -40, seed: s + 1 }
        ),
      ];
    }
    return [
      g.polygon(
        [
          [-12, -torso - 2],
          [12, -torso - 2],
          [11, -4],
          [-11, -4],
        ],
        { ...fill, fill: look.shirt, hachureAngle: 55, seed: s }
      ),
      g.polygon(
        [
          [-11, -4],
          [11, -4],
          [11, 5],
          [-11, 5],
        ],
        { ...fill, fill: look.pants, hachureAngle: -45, seed: s + 1 }
      ),
    ];
  }, seed + 1);

  const hair = sketch((g, s) => {
    const items: Drawable[] = [];
    const hairFill = {
      fill: look.hair,
      fillStyle: "hachure",
      hachureGap: 2.2,
      fillWeight: 1.6,
      hachureAngle: 30,
      stroke: look.hair,
      strokeWidth: 1.8,
      roughness: 0.9,
    };
    if (look.hairStyle === "spiky") {
      items.push(g.polygon(capPolygon(r, Math.PI * 1.1, Math.PI * 1.9, -r * 0.45), { ...hairFill, seed: s }));
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (1.18 + i * 0.13);
        items.push(
          g.line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * (r + 8), Math.sin(a) * (r + 8), {
            stroke: look.hair,
            strokeWidth: 2.6,
            roughness: 0.7,
            seed: s + 2 + i,
          })
        );
      }
    } else if (look.hairStyle === "pigtails") {
      items.push(g.polygon(capPolygon(r, Math.PI * 1.02, Math.PI * 1.98, -r * 0.4), { ...hairFill, seed: s }));
      for (const side of [-1, 1]) {
        items.push(
          g.ellipse(side * (r + 6), -r * 0.2, 12, 15, { ...hairFill, seed: s + (side > 0 ? 5 : 6) }),
          g.polygon(
            [
              [side * (r + 1), -r * 0.55],
              [side * (r + 7), -r * 0.8],
              [side * (r + 7), -r * 0.3],
            ],
            {
              fill: look.bow ?? INK.red,
              fillStyle: "solid",
              stroke: INK.pencil,
              strokeWidth: 1.2,
              roughness: 0.5,
              seed: s + (side > 0 ? 7 : 8),
            }
          )
        );
      }
    } else if (look.hairStyle === "bob") {
      items.push(g.polygon(capPolygon(r, Math.PI * 0.92, Math.PI * 2.08, -r * 0.3), { ...hairFill, seed: s }));
    } else {
      items.push(g.polygon(capPolygon(r, Math.PI * 1.08, Math.PI * 1.92, -r * 0.5), { ...hairFill, seed: s }));
    }
    return items;
  }, seed + 2);

  return { look, p, unit, head, body, hair };
}

type Pose = {
  x: number;
  y: number;
  dir: number;
  mode: "stand" | "walk" | "sit" | "ground";
  phase?: number;
  look?: number;
  rotation?: number;
  armL?: number;
  armR?: number;
  handL?: P;
  handR?: P;
  legSwing?: number;
  headset?: boolean;
  blink?: boolean;
  mouth?: "smile" | "o";
};

type Drawn = { head: P; headR: number; handL: P; handR: P };

function limb(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, seed: number) {
  ctx.beginPath();
  wobbleLine(ctx, ax, ay, bx, by, jitterOf(seed));
  wobbleLine(ctx, ax + 0.4, ay + 0.3, bx - 0.3, by + 0.4, jitterOf(seed + 3));
  ctx.stroke();
}

function fingers(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  ctx.beginPath();
  for (const spread of [-0.6, 0, 0.6]) {
    const a = angle + spread;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * 4.2, y + Math.cos(a) * 4.2);
  }
  ctx.stroke();
}

export function drawFigure(
  ctx: CanvasRenderingContext2D,
  fig: Figure,
  pose: Pose,
  frame: number,
  lw: number
): Drawn {
  const { p, unit } = fig;
  const torso = p.shoulder - p.hip;
  const dir = pose.dir;
  const phase = pose.phase ?? 0;
  const bob = pose.mode === "walk" ? -Math.abs(Math.cos(phase)) * 2.2 : 0;
  const hipY = pose.mode === "stand" || pose.mode === "walk" ? -p.hip + bob : 0;
  const rotation = pose.rotation ?? 0;
  const seed = frame * 17 + (fig.look.kind === "adult" ? 5 : 0);

  ctx.save();
  ctx.translate(pose.x, pose.y);
  if (rotation) ctx.rotate(rotation);
  ctx.scale(unit, unit);
  ctx.translate(0, hipY);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK.pencil;
  const stroke = (2.6 * lw) / unit;
  ctx.lineWidth = stroke;

  /* Kaki */
  const feet: { hip: P; knee?: P; foot: P; toe: number }[] = [];
  if (pose.mode === "stand" || pose.mode === "walk") {
    const swing = pose.mode === "walk" ? Math.sin(phase) * 0.46 : 0;
    const spread = pose.mode === "walk" ? 0.06 : 0.16;
    const angles = [-spread + swing, spread - swing];
    angles.forEach((a, i) => {
      const hx = (i === 0 ? -1 : 1) * p.hipW;
      const lift = pose.mode === "walk" ? Math.max(0, Math.sin(phase + (i === 0 ? 0 : Math.PI))) * 3 : 0;
      feet.push({
        hip: { x: hx, y: 0 },
        foot: { x: hx + Math.sin(a) * p.leg, y: Math.cos(a) * p.leg - lift },
        toe: dir === 0 ? (i === 0 ? -1 : 1) : dir,
      });
    });
  } else if (pose.mode === "sit") {
    const swing = pose.legSwing ?? 0;
    [0, 1].forEach((i) => {
      const off = i === 0 ? -1.5 : 1.5;
      const knee = { x: dir * 15 + off, y: 2 };
      const kick = Math.sin(swing + i * Math.PI) * 0.5;
      feet.push({
        hip: { x: off, y: 0 },
        knee,
        foot: { x: knee.x + Math.sin(kick) * 17 + dir * 2, y: knee.y + Math.cos(kick) * 17 },
        toe: dir || 1,
      });
    });
  } else {
    [0, 1].forEach((i) => {
      feet.push({
        hip: { x: i * 2, y: -2 },
        foot: { x: dir * 31 + i * 3, y: 2 },
        toe: 0,
      });
    });
  }

  feet.forEach((f, i) => {
    if (f.knee) {
      limb(ctx, f.hip.x, f.hip.y, f.knee.x, f.knee.y, seed + i * 7);
      limb(ctx, f.knee.x, f.knee.y, f.foot.x, f.foot.y, seed + i * 9);
    } else {
      limb(ctx, f.hip.x, f.hip.y, f.foot.x, f.foot.y, seed + i * 7);
    }
    ctx.lineWidth = stroke * 1.9;
    ctx.beginPath();
    if (f.toe === 0) {
      ctx.moveTo(f.foot.x, f.foot.y);
      ctx.lineTo(f.foot.x + 1, f.foot.y - 6);
    } else {
      ctx.moveTo(f.foot.x, f.foot.y);
      ctx.lineTo(f.foot.x + f.toe * 6, f.foot.y);
    }
    ctx.stroke();
    ctx.lineWidth = stroke;
  });

  /* Badan */
  drawSketch(ctx, fig.body, frame, lw / unit);

  /* Lengan */
  const shoulderY = -torso + 4;
  const shoulders = [
    { x: -p.shoulderW, y: shoulderY },
    { x: p.shoulderW, y: shoulderY },
  ];
  let armL = pose.armL ?? -0.42;
  let armR = pose.armR ?? 0.42;
  if (pose.mode === "walk") {
    armL = -0.5 + Math.sin(phase) * 0.28;
    armR = 0.5 + Math.sin(phase) * 0.28;
  }
  const hands: P[] = [];
  [armL, armR].forEach((a, i) => {
    const s = shoulders[i];
    const target = i === 0 ? pose.handL : pose.handR;
    const hand = target ?? { x: s.x + Math.sin(a) * p.arm, y: s.y + Math.cos(a) * p.arm };
    limb(ctx, s.x, s.y, hand.x, hand.y, seed + 20 + i * 5);
    const angle = Math.atan2(hand.x - s.x, hand.y - s.y);
    fingers(ctx, hand.x, hand.y, angle);
    hands.push(hand);
  });

  /* Kepala */
  const look = pose.look ?? 0;
  const headX = dir * look * 1.5;
  const headY = -(p.headY - p.hip) - look * 1.2;
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(-dir * look * 0.16);
  drawSketch(ctx, fig.head, frame, lw / unit);

  const r = p.headR;
  const faceX = dir * (2 + look * 3);
  const faceY = -look * r * 0.32;
  ctx.fillStyle = INK.cheek;
  ctx.globalAlpha *= 0.7;
  ctx.beginPath();
  ctx.arc(faceX - r * 0.56, faceY + r * 0.28, r * 0.16, 0, Math.PI * 2);
  ctx.arc(faceX + r * 0.56, faceY + r * 0.28, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha /= 0.7;

  ctx.fillStyle = INK.pencil;
  ctx.strokeStyle = INK.pencil;
  const eyeY = faceY - r * 0.12;
  if (pose.blink) {
    ctx.lineWidth = stroke * 0.7;
    ctx.beginPath();
    ctx.moveTo(faceX - r * 0.42, eyeY);
    ctx.lineTo(faceX - r * 0.2, eyeY);
    ctx.moveTo(faceX + r * 0.2, eyeY);
    ctx.lineTo(faceX + r * 0.42, eyeY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(faceX - r * 0.31, eyeY, r * 0.11, 0, Math.PI * 2);
    ctx.arc(faceX + r * 0.31, eyeY, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = stroke * 0.8;
  ctx.beginPath();
  if ((pose.mouth ?? (look > 0.5 ? "o" : "smile")) === "o") {
    ctx.arc(faceX + dir * 1, faceY + r * 0.42, r * 0.13, 0, Math.PI * 2);
  } else {
    ctx.moveTo(faceX - r * 0.32, faceY + r * 0.34);
    ctx.quadraticCurveTo(faceX, faceY + r * 0.66, faceX + r * 0.32, faceY + r * 0.34);
  }
  ctx.stroke();

  drawSketch(ctx, fig.hair, frame, lw / unit);

  if (pose.headset) drawHeadset(ctx, r, lw / unit);
  ctx.restore();
  ctx.restore();

  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const toWorld = (lx: number, ly: number): P => {
    const x = lx * unit;
    const y = (ly + hipY) * unit;
    return { x: pose.x + x * cos - y * sin, y: pose.y + x * sin + y * cos };
  };

  return {
    head: toWorld(headX, headY),
    headR: r * unit,
    handL: toWorld(hands[0].x, hands[0].y),
    handR: toWorld(hands[1].x, hands[1].y),
  };
}

/* Headset digambar di sekitar titik pusat kepala dengan jari-jari r. */
export function drawHeadset(ctx: CanvasRenderingContext2D, r: number, lw: number) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = INK.pencil;
  ctx.lineWidth = 2.2 * lw;
  ctx.beginPath();
  ctx.arc(0, -1, r + 3.5, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  ctx.strokeStyle = INK.red;
  ctx.lineWidth = 4.2 * lw;
  ctx.beginPath();
  ctx.arc(0, -1, r + 3.5, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = INK.red;
    ctx.strokeStyle = INK.pencil;
    ctx.lineWidth = 1.8 * lw;
    ctx.beginPath();
    ctx.ellipse(side * (r + 1.5), 1, 4.6, 7.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/* Jari yang menggenggam tepi buku atau amplop, digambar setelah bendanya. */
export function drawGrip(ctx: CanvasRenderingContext2D, x: number, y: number, side: 1 | -1, lw: number) {
  ctx.lineCap = "round";
  ctx.strokeStyle = INK.pencil;
  ctx.lineWidth = 2 * lw;
  ctx.beginPath();
  for (const [dy, len] of [
    [-1.9, 1.7],
    [0, 2.2],
    [1.9, 1.7],
  ]) {
    ctx.moveTo(x + side * 1, y + dy * 0.7);
    ctx.quadraticCurveTo(x - side * len * 0.4, y + dy - 0.3, x - side * len, y + dy);
  }
  ctx.stroke();
}
