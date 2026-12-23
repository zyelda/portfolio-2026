import { type Mat } from "./math";
import { INK } from "./palette";
import { handOf, hatchShadow, outline, ring, scribble, solid, trace, type Hand, type InkEnv, type Pen, type Pt } from "./pen";
import { VARIANTS } from "./sketch";
import { PAGE_H as H, PAGE_W as W } from "./world";

/*
  Buku tulis spiral. Titik (0,0) ada di ujung atas punggung buku, satuannya
  piksel halaman. Lembar dibalik seperti animasi gambar tangan: lebarnya
  menyempit lalu melebar di sisi lain sambil ujung luarnya terangkat.
*/
export type PageId = "cover" | "photo" | "about" | "study" | "stack";

/* Sampul biru sedikit lebih besar dari halamannya. */
const COVER_PAD = 19;

type Turn = { c: number; lift: number };

const turnOf = (t: number): Turn => ({ c: Math.cos(t * Math.PI), lift: Math.sin(t * Math.PI) * 0.16 });

type Face = { mat: Mat | null; clip: [number, number]; hidden: boolean };

/* Letak setiap halaman HTML: transformasi lembar dan bagian yang tertutup lembar lain (piksel dari kiri dan kanan). */
export function bookFaces(cover: number, leaf: number): Record<PageId, Face> {
  const C = turnOf(cover);
  const L = turnOf(leaf);
  const matOf = (t: Turn): Mat | null => (t.lift < 1e-3 ? null : [Math.abs(t.c), t.c > 0 ? -t.lift : t.lift, 0, 1, 0, 0]);
  const face = (t: Turn | null, side: 1 | -1, behind: number): Face => {
    /* Bagian yang tertutup dihitung di ukuran halaman sebelum menyempit. */
    const covered = Math.min(W, behind / Math.max(0.01, Math.abs(t ? t.c : 1)));
    const gone = (t !== null && Math.sign(t.c || 1) !== side) || covered >= W - 0.5;
    return { mat: t ? matOf(t) : null, clip: side > 0 ? [covered, 0] : [0, covered], hidden: gone };
  };
  const under = (t: Turn, side: 1 | -1) => Math.max(0, t.c * side) * W;
  return {
    cover: face(C, 1, 0),
    photo: face(C, -1, under(L, -1)),
    about: face(L, 1, under(C, 1)),
    study: face(L, -1, 0),
    stack: face(null, 1, Math.max(under(C, 1), under(L, 1))),
  };
}

const HANDS: Record<string, Hand> = Object.fromEntries(
  ["back", "cover", "leaf", "base", "edge1", "edge2", "ribbon"].map((name, i) => [name, handOf(4100 + i * 37)])
);

function sheetEdges(t: Turn, pad: number): Pt[][] {
  const w = W + pad;
  const n = 10;
  const at = (u: number, y: number): Pt => ({
    x: u * w * t.c,
    y: y - u * w * t.lift - Math.sin(u * Math.PI) * t.lift * 90 + u * 4,
    free: 0,
  });
  const span = (from: number, to: number, y: number) => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, y));
  const top = -pad;
  const bottom = H + pad;
  const side = (u: number, a: number, b: number) => Array.from({ length: n + 1 }, (_, i) => at(u, a + ((b - a) * i) / n));
  return [span(0, 1, top), side(1, top, bottom), span(1, 0, bottom), side(0, bottom, top)];
}

function sheet(ctx: CanvasRenderingContext2D, env: InkEnv, hand: Hand, t: Turn, kind: "page" | "cover") {
  const pen: Pen = { item: hand, env, amp: kind === "cover" ? 7 : 5 };
  const edges = sheetEdges(t, kind === "cover" ? COVER_PAD : 0);
  const body = trace(pen, edges, env.frame);
  if (kind === "cover") {
    solid(ctx, body, "#6fa6e6");
    scribble(ctx, env, body, INK.blue, 15, 8, -38);
    outline(ctx, env, (v) => trace(pen, edges, v), INK.graphite, 8);
    return;
  }
  solid(ctx, body, INK.page);
  ctx.save();
  ctx.clip(body);
  ctx.transform(t.c, -t.lift, 0, 1, 0, 0);
  const j = hand.jitter[env.frame % VARIANTS];
  ctx.strokeStyle = "#b9d3f0";
  ctx.lineWidth = 2.2 * env.lw;
  ctx.beginPath();
  for (let y = 88, k = 0; y < H - 14; y += 34, k += 4) {
    ctx.moveTo(6, y + j[k] * 3);
    ctx.quadraticCurveTo(W * 0.3, y + j[k + 1] * 7, W * 0.55, y + j[k + 2] * 3);
    ctx.quadraticCurveTo(W * 0.8, y - j[k + 1] * 7, W - 4, y + j[k + 3] * 3);
  }
  ctx.stroke();
  /* Garis margin ada di kiri tiap halaman: dekat punggung di kanan, di tepi luar di kiri. */
  const m = t.c > 0 ? 46 : W - 46;
  ctx.strokeStyle = "#ee8f8a";
  ctx.lineWidth = 2.6 * env.lw;
  ctx.beginPath();
  ctx.moveTo(m + j[80] * 4, -30);
  ctx.quadraticCurveTo(m + j[81] * 9, H * 0.4, m + j[82] * 4, H * 0.6);
  ctx.quadraticCurveTo(m - j[81] * 8, H * 0.8, m + j[83] * 4, H + 30);
  ctx.stroke();
  /* Arsir pensil di lekukan punggung buku */
  const crease = new Path2D();
  crease.moveTo(0, -20);
  crease.quadraticCurveTo(30, H / 2, 0, H + 20);
  crease.closePath();
  ctx.globalAlpha *= 0.3;
  scribble(ctx, env, crease, INK.pencil, 9, 3, 62);
  ctx.restore();
  outline(ctx, env, (v) => trace(pen, edges, v), INK.graphite, 5);
}

function rings(ctx: CanvasRenderingContext2D, env: InkEnv, closed: boolean) {
  const j = HANDS.back.jitter[env.frame % VARIANTS];
  const n = 13;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const y = 26 + (i * (H - 52)) / (n - 1) + j[i] * 3;
    const a = closed ? -13 : -15;
    const b = closed ? 12 : 15;
    ctx.fillStyle = INK.graphite;
    ctx.beginPath();
    ctx.ellipse(b, y + 4, 3.6, 3.2, 0, 0, Math.PI * 2);
    if (!closed) ctx.ellipse(a, y + 4, 3.6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(a, y + 4);
    ctx.bezierCurveTo(a - 3 + j[i + 20] * 4, y - 15, b + 3 + j[i + 40] * 4, y - 15, b, y + 4);
    ctx.strokeStyle = INK.graphite;
    ctx.lineWidth = 7 * env.lw;
    ctx.stroke();
    ctx.strokeStyle = "#cfd4da";
    ctx.lineWidth = 2.6 * env.lw;
    ctx.stroke();
  }
}

/* Pita pembatas berayun di bawah buku. */
function ribbon(ctx: CanvasRenderingContext2D, env: InkEnv, x: number) {
  const sway = env.live ? Math.sin(env.t * 1.9) * (7 + env.gust * 16) : 4;
  const pen: Pen = { item: HANDS.ribbon, env, amp: 3 };
  const y = H - 6;
  const shape = ring([
    [x - 10, y],
    [x + 10, y],
    [x + 12 + sway, y + 84],
    [x + 1 + sway, y + 70],
    [x - 10 + sway, y + 86],
  ]);
  const body = trace(pen, shape, env.frame);
  solid(ctx, body, "#f07a74");
  scribble(ctx, env, body, INK.red, 9, 5, 70);
  outline(ctx, env, (v) => trace(pen, shape, v), INK.appleDark, 4);
}

export function drawBook(ctx: CanvasRenderingContext2D, env: InkEnv, cover: number, leaf: number, contents: (page: PageId) => void) {
  const C = turnOf(cover);
  const L = turnOf(leaf);
  const flat: Turn = { c: 1, lift: 0 };
  const closed = cover < 0.02;

  const back: Pen = { item: HANDS.back, env, amp: 7 };
  const board = sheetEdges(flat, COVER_PAD);
  const boardPath = trace(back, board, env.frame);
  hatchShadow(ctx, env, boardPath, 10, 14);
  ribbon(ctx, env, 210);
  solid(ctx, boardPath, "#6fa6e6");
  scribble(ctx, env, boardPath, INK.blue, 15, 8, -38);
  outline(ctx, env, (v) => trace(back, board, v), INK.graphite, 8);

  if (!closed) {
    /* Tumpukan halaman di bawah halaman kanan */
    for (const [i, off] of [6, 3].entries()) {
      const pen: Pen = { item: HANDS[`edge${i + 1}`], env, amp: 4 };
      const edges = sheetEdges(flat, 0);
      ctx.save();
      ctx.translate(off, off);
      solid(ctx, trace(pen, edges, env.frame), INK.page);
      outline(ctx, env, (v) => trace(pen, edges, v), INK.graphite, 3.2);
      ctx.restore();
    }
    sheet(ctx, env, HANDS.base, flat, "page");
    contents("stack");
  }

  const drawCover = () => {
    sheet(ctx, env, HANDS.cover, C, "cover");
    if (C.c >= 0) {
      contents("cover");
      return;
    }
    sheet(ctx, env, HANDS.edge2, C, "page");
    contents("photo");
  };
  const drawLeaf = () => {
    if (closed) return;
    sheet(ctx, env, HANDS.leaf, L, "page");
    contents(L.c > 0 ? "about" : "study");
  };

  if (C.c < 0) {
    drawCover();
    drawLeaf();
  } else {
    drawLeaf();
    drawCover();
  }
  rings(ctx, env, closed);
}
