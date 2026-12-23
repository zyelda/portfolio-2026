import { hash } from "./math";
import { INK } from "./palette";
import { drawDoodle } from "./doodles";
import { drawEnvelope } from "./envelope";
import { VARIANTS } from "./sketch";
import {
  JITTER,
  handOf,
  hatchShadow,
  nail,
  outline,
  ring,
  scribble,
  solid,
  trace,
  type InkEnv,
  type InkItem,
  type Pen,
  type Pt,
} from "./pen";

export type { InkEnv, InkItem } from "./pen";

/*
  Elemen HTML yang diberi atribut data-ink tidak punya latar CSS sendiri.
  Permukaannya digambar di kanvas dengan krayon yang sama seperti pohon.

  data-ink      jenis benda (paper, cloud, button, ...)
  data-tilt     kemiringan tetap, derajat
  data-swing    ayunan karena angin, derajat
  data-pivot    titik gantung, "x y" sebagai pecahan ukuran
  data-flutter  kibaran tepi bawah, piksel
  data-color    warna utama
  data-value    nilai 0..1 untuk batang krayon
*/

const RAD = Math.PI / 180;

function num(value: string | undefined, fallback = 0) {
  const n = Number(value);
  return value !== undefined && Number.isFinite(n) ? n : fallback;
}

function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/* Mengukur ulang semua elemen bertinta di dalam root. Jitter lama dipakai lagi supaya garisnya tidak berubah. */
export function readInk(root: HTMLElement, old: InkItem[]): InkItem[] {
  const known = new Map(old.map((item) => [item.el, item]));
  const fresh = new Map<HTMLElement, InkItem>();
  const list: InkItem[] = [];
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-ink]"));
  if (root.dataset.ink) els.unshift(root);

  els.forEach((el, index) => {
    if (!el.offsetWidth && !el.offsetHeight) return;
    const d = el.dataset;
    const pos = offsetWithin(el, root);
    let item = known.get(el);
    if (!item) {
      const seed = hash(`${d.ink}-${d.seed ?? index}`);
      item = {
        el,
        parent: null,
        kind: "",
        x: 0,
        y: 0,
        w: 0,
        h: 0,
        tilt: 0,
        swing: 0,
        px: 0.5,
        py: 0.5,
        color: "",
        value: 1,
        ...handOf(seed),
        hot: 0,
        angle: 0,
        shear: 0,
        mat: null,
        hidden: false,
        late: false,
        open: 0,
        rise: 0,
        css: null,
      };
    }
    const pivot = (d.pivot ?? "0.5 0.5").split(" ");
    item.kind = d.ink ?? "";
    item.x = pos.x;
    item.y = pos.y;
    item.w = el.offsetWidth;
    item.h = el.offsetHeight;
    item.tilt = num(d.tilt) * RAD;
    item.swing = num(d.swing) * RAD;
    item.px = num(pivot[0], 0.5);
    item.py = num(pivot[1], 0.5);
    item.flutter = num(d.flutter);
    item.color = d.color ?? "";
    item.value = num(d.value, 1);
    item.late = el.closest("[data-late]") !== null;
    const up = el === root ? null : el.parentElement?.closest<HTMLElement>("[data-ink]");
    item.parent = up ? (fresh.get(up) ?? null) : null;
    fresh.set(el, item);
    list.push(item);
  });
  return list;
}

function wave(item: InkItem, env: InkEnv) {
  return Math.sin(env.t * 1.7 + item.phase) * 0.7 + Math.sin(env.t * 2.9 + item.phase * 1.6) * 0.3;
}

/*
  Sudut ayunan dihitung sekali per frame, lalu dipakai kanvas dan elemen HTML-nya.
  Saat hold, sudutnya ditahan: mengubah elemen di dalam papan selama kamera
  bergerak memaksa browser melukis ulang seluruh papan di setiap frame.
*/
export function poseInk(item: InkItem, env: InkEnv, hold = false) {
  const el = item.el;
  const usable = el.matches("a, button, label");
  const off = usable && el.matches(":disabled");
  const want = usable && !off && el.matches(":hover, :focus-visible, :has(:focus-visible)") ? 1 : 0;
  item.hot += (want - item.hot) * (env.live ? 0.35 : 1);
  if (hold && item.css !== null) return;
  const busy = item.swing > 0 && el.contains(document.activeElement) && document.activeElement?.matches("input, textarea");
  const wind = env.live && !busy ? wave(item, env) * (0.35 + env.gust) : 0;
  const press = usable && el.matches(":active") ? 0.05 : 0;
  const angle = item.tilt + item.swing * wind + item.hot * -0.035 + press;
  const shear = item.flutter ? item.swing * 0.8 * (env.live && !busy ? Math.sin(env.t * 2.3 + item.phase) * (0.3 + env.gust) : 0) : 0;
  const ease = env.live && item.css !== null ? 0.22 : 1;
  item.angle += (angle - item.angle) * ease;
  item.shear += (shear - item.shear) * ease;
}

export function styleInk(item: InkItem) {
  const css =
    Math.abs(item.angle) + Math.abs(item.shear) < 1e-4
      ? ""
      : `rotate(${item.angle.toFixed(4)}rad)${item.shear ? ` skewX(${(-item.shear).toFixed(4)}rad)` : ""}`;
  if (css === item.css) return;
  item.css = css;
  item.el.style.transformOrigin = `${item.px * 100}% ${item.py * 100}%`;
  item.el.style.transform = css;
}

type Painter = (ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv) => void;

function paper(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv, fill: string, weight: number, shadow: boolean) {
  const { w, h } = item;
  const pen: Pen = { item, env, amp: 4 };
  const lift = item.flutter ? 16 + (env.live ? Math.max(0, Math.sin(env.t * 2.1 + item.phase)) * 16 * (0.4 + env.gust) : 0) : 0;
  const c = Math.min(lift, w * 0.2, h * 0.2);
  const edges = c
    ? ring([
        [1, 2],
        [w - 2, 0],
        [w, h - c, 0.8],
        [w - c, h, 1],
        [2, h - 2, 1],
      ])
    : ring([
        [1, 2],
        [w - 2, 0],
        [w, h - 1, 1],
        [2, h, 1],
      ]);
  const body = trace(pen, edges, env.frame);
  if (shadow) hatchShadow(ctx, env, body, 7, 9);
  solid(ctx, body, fill);
  if (item.el.dataset.ruled !== undefined) ruled(ctx, item, env, body);
  outline(ctx, env, (v) => trace(pen, edges, v), INK.graphite, weight);
  if (c) {
    const fold = trace(
      pen,
      ring([
        [w - c, h, 1],
        [w - c * 0.92, h - c * 0.95, 0.9],
        [w, h - c, 0.8],
      ]),
      env.frame
    );
    solid(ctx, fold, "#e9dfcc");
    ctx.strokeStyle = INK.graphite;
    ctx.lineWidth = weight * 0.75 * env.lw;
    ctx.stroke(fold);
  }
  for (const at of (item.el.dataset.nail ?? "").split(" ")) {
    if (at === "top") nail(ctx, pen, w / 2, 12);
    if (at === "left") nail(ctx, pen, 16, 14);
    if (at === "right") nail(ctx, pen, w - 16, 14);
  }
}

/* Garis buku tulis yang ditarik tangan, dipotong mengikuti bentuk kertasnya. */
function ruledLines(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv, w: number, h: number, top: number, gap: number, color: string) {
  const j = item.jitter[env.frame % VARIANTS];
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8 * env.lw;
  ctx.beginPath();
  let k = 0;
  for (let y = top; y < h - 6; y += gap) {
    ctx.moveTo(4, y + j[k++ % JITTER] * 2.4);
    const n = 4;
    for (let i = 1; i <= n; i++) {
      const x1 = (w * i) / n;
      ctx.quadraticCurveTo(x1 - w / n / 2, y + j[k++ % JITTER] * 4, x1, y + j[k++ % JITTER] * 2.4);
    }
  }
  ctx.stroke();
}

function ruled(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv, clip: Path2D) {
  ctx.save();
  ctx.clip(clip);
  ruledLines(ctx, item, env, item.w, item.h, num(item.el.dataset.ruled, 60), num(item.el.dataset.gap, 34), "#bcd4ee");
  ctx.restore();
}

/* Awan pikiran: tonjolan di sekeliling superelips, masing-masing mengembang pelan bergantian. */
function cloudPath(item: InkItem, env: InkEnv, variant: number) {
  const { w, h } = item;
  const j = item.jitter[variant % VARIANTS];
  const n = Math.max(9, Math.round((w + h) / 62));
  const rx = w / 2 - 15;
  const ry = h / 2 - 15;
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62;
  const at = (i: number) => {
    const a = ((i % n) / n) * Math.PI * 2 + 0.22;
    return {
      x: w / 2 + curve(Math.cos(a)) * rx + j[(i % n) * 2] * 5,
      y: h / 2 + curve(Math.sin(a)) * ry + j[(i % n) * 2 + 1] * 5,
    };
  };
  const path = new Path2D();
  const start = at(0);
  path.moveTo(start.x, start.y);
  for (let i = 0; i < n; i++) {
    const a = at(i);
    const b = at(i + 1);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const breathe = env.live ? Math.sin(env.t * 1.3 + i * 1.9) * 0.07 : 0;
    const bulge = len * (0.6 + breathe + ((i * 7) % 4) * 0.05);
    path.quadraticCurveTo(mx + (dy / len) * bulge, my - (dx / len) * bulge, b.x, b.y);
  }
  path.closePath();
  return path;
}

const cloud: Painter = (ctx, item, env) => {
  const body = cloudPath(item, env, env.frame);
  hatchShadow(ctx, env, body, 6, 8);
  solid(ctx, body, "#ffffff");
  outline(ctx, env, (v) => cloudPath(item, env, v), INK.graphite, 5);
};

function plank(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv, right: boolean) {
  const { w, h } = item;
  const pen: Pen = { item, env, amp: 5 };
  const tip = 44;
  const flip = (x: number) => (right ? x : w - x);
  const shape = ring([
    [flip(2), 5],
    [flip(w - tip), 1],
    [flip(w), h / 2],
    [flip(w - tip - 2), h - 1],
    [flip(0), h - 4],
  ]);
  const body = trace(pen, shape, env.frame);
  hatchShadow(ctx, env, body, 6, 8);
  solid(ctx, body, INK.plank);
  ctx.save();
  ctx.globalAlpha *= 0.5;
  scribble(ctx, env, body, "#d99850", 13, 5, right ? 4 : -4);
  ctx.restore();
  outline(ctx, env, (v) => trace(pen, shape, v), INK.barkDark, 5);
  nail(ctx, pen, item.px * w, h * 0.3, 6.5);
  nail(ctx, pen, item.px * w, h * 0.7, 6.5);
}

const sign: Painter = (ctx, item, env) => {
  const { w, h } = item;
  const pen: Pen = { item, env, amp: 6 };
  const shape = ring([
    [2, 4],
    [w - 3, 0],
    [w, h - 3],
    [0, h],
  ]);
  const body = trace(pen, shape, env.frame);
  const off = item.el.matches(":disabled");
  hatchShadow(ctx, env, body, 5, 7);
  solid(ctx, body, off ? "#ffffff" : INK.butter);
  scribble(ctx, env, body, off ? "#f3dfa0" : item.color || INK.yellow, item.hot > 0.5 ? 8 : 11, item.hot > 0.5 ? 6 : 5, item.hot > 0.5 ? 34 : -36);
  outline(ctx, env, (v) => trace(pen, shape, v), INK.graphite, 4.5);
  if (item.el.dataset.nail) nail(ctx, pen, w / 2, 11, 6);
};

/* Bentuk batu kerikil: kotak yang sudutnya sangat bulat dan tidak sama. */
function pebble(w: number, h: number): Pt[][] {
  const n = 28;
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = ((i % n) / n) * Math.PI * 2 - 2.2;
    const curve = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;
    return {
      x: w / 2 + curve(Math.cos(a), w > h * 2 ? 0.34 : 0.55) * (w / 2 - 1),
      y: h / 2 + curve(Math.sin(a), 0.55) * (h / 2 - 1),
      free: 0,
    };
  });
  return [pts];
}

/* Tombol: gumpalan krayon. Saat disorot, warnanya digosok lebih rapat. */
const button: Painter = (ctx, item, env) => {
  const pen: Pen = { item, env, amp: 3.4 };
  const shape = pebble(item.w, item.h);
  const body = trace(pen, shape, env.frame);
  const off = item.el.matches(":disabled");
  const soft = item.el.dataset.soft !== undefined;
  if (off) {
    solid(ctx, body, "#ffffff");
    scribble(ctx, env, body, "#e4ddd3", 12, 4, -36);
    outline(ctx, env, (v) => trace(pen, shape, v), "#8d857d", 3.2);
    return;
  }
  hatchShadow(ctx, env, body, 4, 6);
  solid(ctx, body, soft ? "#ffffff" : (item.el.dataset.base ?? INK.butter));
  if (!soft || item.hot > 0.05) {
    ctx.save();
    if (soft) ctx.globalAlpha *= item.hot * 0.8;
    scribble(ctx, env, body, item.color || INK.yellow, item.hot > 0.5 ? 8 : 12, item.hot > 0.5 ? 6 : 5, item.hot > 0.5 ? 38 : -36);
    ctx.restore();
  }
  outline(ctx, env, (v) => trace(pen, shape, v), INK.graphite, 4.2);
};

const tag: Painter = (ctx, item, env) => {
  const pen: Pen = { item, env, amp: 3.5 };
  const { w, h } = item;
  const shape = ring([
    [2, 2],
    [w - 2, 0],
    [w, h - 1],
    [0, h],
  ]);
  const body = trace(pen, shape, env.frame);
  solid(ctx, body, item.color || INK.page);
  outline(ctx, env, (v) => trace(pen, shape, v), INK.graphite, 3);
};

/* Garis untuk menulis di dalam kolom isian. */
const lines: Painter = (ctx, item, env) => {
  const gap = num(item.el.dataset.gap, 34);
  const focused = item.el.matches(":focus-within");
  ruledLines(ctx, item, env, item.w, item.h + 8, gap - 5, gap, focused ? "#2f6fcf" : "#5f8fc9");
  if (!focused) return;
  /* Penanda fokus digambar krayon, menggantikan garis kotak bawaan browser. */
  const { w, h } = item;
  const shape = ring([
    [-5, -3],
    [w + 5, -5],
    [w + 6, h + 5],
    [-6, h + 4],
  ]);
  outline(ctx, env, (v) => trace({ item, env, amp: 4 }, shape, v), "#2f6fcf", 3);
};

const box: Painter = (ctx, item, env) => {
  const pen: Pen = { item, env, amp: 4 };
  const { w, h } = item;
  const shape = ring([
    [2, 1],
    [w - 1, 3],
    [w - 2, h - 1],
    [0, h - 2],
  ]);
  solid(ctx, trace(pen, shape, env.frame), item.color || "#ffffff");
  outline(ctx, env, (v) => trace(pen, shape, v), item.el.matches(":focus-within") ? "#2f6fcf" : INK.graphite, 3.4);
};

const underline: Painter = (ctx, item, env) => {
  const j = item.jitter[env.frame % VARIANTS];
  const host = item.el.closest("a, button");
  const hot = host?.matches(":hover, :focus-visible") ? 1 : 0;
  const y = item.h - 1;
  const n = Math.max(2, Math.round(item.w / 26));
  ctx.strokeStyle = item.color || "#c8342b";
  ctx.lineWidth = (hot ? 6 : 3.6) * env.lw;
  ctx.beginPath();
  ctx.moveTo(0, y + j[0] * 4);
  for (let i = 1; i <= n; i++) {
    const x = (item.w * i) / n;
    ctx.quadraticCurveTo(x - item.w / n / 2, y + (i % 2 ? 4 : -4) + j[i * 2] * 4, x, y + j[i * 2 + 1] * 4);
  }
  ctx.stroke();
};

/* Bekas spidol di belakang teks penting. */
const marker: Painter = (ctx, item, env) => {
  const j = item.jitter[env.frame % VARIANTS];
  const rows = Math.max(1, Math.round(item.h / num(item.el.dataset.gap, 34)));
  const step = item.h / rows;
  ctx.strokeStyle = item.color || "#ffe27a";
  ctx.lineWidth = step * 0.72;
  ctx.beginPath();
  for (let r = 0; r < rows; r++) {
    const y = step * (r + 0.55);
    ctx.moveTo(4, y + j[r * 4] * 5);
    ctx.quadraticCurveTo(item.w / 2, y + j[r * 4 + 1] * 8, item.w - 6 + j[r * 4 + 2] * 14, y + j[r * 4 + 3] * 5);
  }
  ctx.stroke();
};

/* Batang krayon sepanjang data-value dari lebar elemennya. */
const crayon: Painter = (ctx, item, env) => {
  const pen: Pen = { item, env, amp: 2.6 };
  const w = Math.max(34, item.w * item.value);
  const { h } = item;
  const shape = ring(
    [
      [1, 2],
      [w - 18, 1],
      [w, h * 0.42],
      [w - 1, h * 0.62],
      [w - 18, h - 1],
      [0, h - 2],
    ],
    40
  );
  const body = trace(pen, shape, env.frame);
  solid(ctx, body, "#ffffff");
  scribble(ctx, env, body, item.color, 5, 3.6, 12);
  outline(ctx, env, (v) => trace(pen, shape, v), INK.graphite, 3);
  ctx.lineWidth = 2.4 * env.lw;
  ctx.beginPath();
  ctx.moveTo(w - 18, 2);
  ctx.lineTo(w - 19, h - 2);
  ctx.moveTo(9, 2);
  ctx.lineTo(8, h - 2);
  ctx.stroke();
};

/* Foto yang dijepit di jemuran. */
const photo: Painter = (ctx, item, env) => {
  const { w } = item;
  paper(ctx, item, env, "#ffffff", 5, true);
  const pen: Pen = { item, env, amp: 3 };
  for (const x of [w * 0.26, w * 0.74]) {
    const peg = ring([
      [x - 9, -20],
      [x + 8, -21],
      [x + 9, 20],
      [x - 8, 21],
    ]);
    const body = trace(pen, peg, env.frame);
    solid(ctx, body, INK.plank);
    scribble(ctx, env, body, INK.wood, 7, 3.4, 80);
    outline(ctx, env, (v) => trace(pen, peg, v), INK.barkDark, 3.4);
  }
};

type Source = HTMLImageElement | HTMLVideoElement;

function sizeOf(el: Source) {
  if (el instanceof HTMLVideoElement) return el.readyState >= 2 ? { w: el.videoWidth, h: el.videoHeight } : null;
  return el.complete && el.naturalWidth ? { w: el.naturalWidth, h: el.naturalHeight } : null;
}

function sourceOf(item: InkItem) {
  return item.el.matches("img, video") ? (item.el as Source) : item.el.querySelector<Source>("img, video");
}

/* Ukuran tujuan dihitung dari perbandingan sisi saja: ukuran asli gambar srcset tidak bisa dipercaya di semua peramban. */
function paint(ctx: CanvasRenderingContext2D, item: InkItem, source: Source, size: { w: number; h: number }) {
  const k = Math.max(item.w / size.w, item.h / size.h);
  const w = size.w * k;
  const h = size.h * k;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, (item.w - w) / 2, (item.h - h) * num(item.el.dataset.focus, 0.5), w, h);
}

const frameOf = (item: InkItem) =>
  ring([
    [1, 2],
    [item.w - 1, 0],
    [item.w, item.h - 2],
    [2, item.h],
  ]);

/* Foto dan video ikut digambar di kanvas, jadi tepinya goyah dan selotip bisa menutupinya. */
const picture: Painter = (ctx, item, env) => {
  const pen: Pen = { item, env, amp: 4 };
  const shape = frameOf(item);
  const body = trace(pen, shape, env.frame);
  const source = sourceOf(item);
  const size = source ? sizeOf(source) : null;
  if (source && size) {
    ctx.save();
    ctx.clip(body);
    paint(ctx, item, source, size);
    ctx.restore();
  } else {
    solid(ctx, body, "#f3eee6");
    scribble(ctx, env, body, "#e2d9cc", 14, 4, -36);
  }
  outline(ctx, env, (v) => trace(pen, shape, v), INK.graphite, 4);
};

/*
  Butiran krayon melubangi seluruh kanvas, termasuk foto. Setelah itu fotonya
  digambar lagi dari belakang supaya lubangnya tertutup dan wajah tetap jelas.
*/
export function mendPicture(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv) {
  const source = sourceOf(item);
  const size = source ? sizeOf(source) : null;
  if (!source || !size) return;
  for (let up: InkItem | null = item; up; up = up.parent) if (up.hidden) return;
  ctx.save();
  applyTransform(ctx, item);
  ctx.translate(item.x, item.y);
  ctx.clip(trace({ item, env, amp: 4 }, frameOf(item), env.frame));
  ctx.globalAlpha = 0.86;
  paint(ctx, item, source, size);
  ctx.restore();
}

/* Ikon tech stack: gambar SVG yang ikut dilubangi butiran krayon di kanvas. */
const icon: Painter = (ctx, item, env) => {
  const source = item.el as HTMLImageElement;
  if (!sizeOf(source)) return;
  const j = item.jitter[env.frame % VARIANTS];
  ctx.translate(item.w / 2 + j[0] * 1.6, item.h / 2 + j[1] * 1.6);
  ctx.rotate(j[2] * 0.14);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, -item.w / 2, -item.h / 2, item.w, item.h);
};

/* Dua utas benang penggantung di kiri dan kanan kotaknya. */
const strings: Painter = (ctx, item, env) => {
  const j = item.jitter[env.frame % VARIANTS];
  ctx.strokeStyle = INK.graphite;
  ctx.lineWidth = 2.8 * env.lw;
  ctx.beginPath();
  for (const [i, x] of [item.w * 0.16, item.w * 0.84].entries()) {
    ctx.moveTo(x + j[i] * 2, -4);
    ctx.quadraticCurveTo(x + j[i + 2] * 5, item.h / 2, x + j[i + 4] * 2, item.h + 4);
  }
  ctx.stroke();
};

const tape: Painter = (ctx, item, env) => {
  const pen: Pen = { item, env, amp: 5 };
  const body = trace(
    pen,
    ring([
      [0, 2],
      [item.w, 0],
      [item.w - 2, item.h],
      [2, item.h - 1],
    ]),
    env.frame
  );
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.9;
  solid(ctx, body, "#f9dc77");
  ctx.globalAlpha = alpha;
  scribble(ctx, env, body, INK.yellow, 9, 4, 60);
};

const doodle: Painter = (ctx, item, env) => {
  ctx.save();
  ctx.scale(item.w / 100, item.h / 100);
  drawDoodle(ctx, item.el.dataset.doodle ?? "sun", env.frame, env.lw * (100 / Math.max(item.w, 1)) ** 0.5);
  ctx.restore();
};

const rule: Painter = (ctx, item, env) => {
  const j = item.jitter[env.frame % VARIANTS];
  ctx.strokeStyle = item.color || INK.graphite;
  ctx.lineWidth = 3.2 * env.lw;
  ctx.beginPath();
  ctx.moveTo(0, item.h / 2 + j[0] * 3);
  const n = Math.max(3, Math.round(item.w / 90));
  for (let i = 1; i <= n; i++) {
    const x = (item.w * i) / n;
    ctx.quadraticCurveTo(x - item.w / n / 2, item.h / 2 + j[i * 2] * 7, x, item.h / 2 + j[i * 2 + 1] * 4);
  }
  ctx.stroke();
};

const PAINTERS: Record<string, Painter> = {
  paper: (ctx, item, env) => paper(ctx, item, env, item.color || INK.page, 5, item.el.dataset.flat === undefined),
  note: (ctx, item, env) => paper(ctx, item, env, item.color || "#fff3a6", 3.6, true),
  "plank-right": (ctx, item, env) => plank(ctx, item, env, true),
  "plank-left": (ctx, item, env) => plank(ctx, item, env, false),
  envelope: (ctx, item, env) => drawEnvelope(ctx, item, env, num(item.el.dataset.letter, item.h * 0.58)),
  cloud,
  sign,
  button,
  tag,
  lines,
  box,
  underline,
  marker,
  crayon,
  photo,
  picture,
  icon,
  strings,
  tape,
  doodle,
  rule,
};

function applyTransform(ctx: CanvasRenderingContext2D, item: InkItem) {
  if (item.parent) applyTransform(ctx, item.parent);
  if (!item.angle && !item.shear && !item.mat) return;
  const x = item.x + item.px * item.w;
  const y = item.y + item.py * item.h;
  ctx.translate(x, y);
  if (item.mat) ctx.transform(...item.mat);
  ctx.rotate(item.angle);
  if (item.shear) ctx.transform(1, 0, Math.tan(-item.shear), 1, 0, 0);
  ctx.translate(-x, -y);
}

export function drawInk(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv) {
  const painter = PAINTERS[item.kind];
  if (!painter) return;
  for (let up: InkItem | null = item; up; up = up.parent) if (up.hidden) return;
  ctx.save();
  applyTransform(ctx, item);
  ctx.translate(item.x, item.y);
  painter(ctx, item, env);
  ctx.restore();
}
