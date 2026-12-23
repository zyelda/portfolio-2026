import { clamp01, lerp, segment } from "./math";
import { INK } from "./palette";
import { hatchShadow, outline, ring, scribble, solid, trace, type InkEnv, type InkItem, type Pen } from "./pen";
import { VARIANTS } from "./sketch";

/*
  Amplop kertas cokelat. item.open 0..1 membuka tutupnya ke atas, item.rise
  0..1 menarik surat keluar sejauh `letter` piksel. Tutup yang sudah lewat
  tegak digambar di belakang surat supaya suratnya bisa keluar.
*/
export function drawEnvelope(ctx: CanvasRenderingContext2D, item: InkItem, env: InkEnv, letter: number) {
  const { w, h } = item;
  const pen: Pen = { item, env, amp: 4 };
  const flapH = h * 0.52;
  const turn = 1 - 2 * clamp01(item.open);

  const body = ring([
    [1, 2],
    [w - 2, 0],
    [w, h - 1],
    [2, h],
  ]);
  const back = trace(pen, body, env.frame);
  hatchShadow(ctx, env, back, 6, 9);
  solid(ctx, back, INK.kraftDark);

  const flap = () => {
    const tip = flapH * turn;
    const shape = ring([
      [2, 3],
      [w - 3, 2],
      [w * 0.54, tip],
      [w * 0.46, tip + 1],
    ]);
    const path = trace(pen, shape, env.frame);
    solid(ctx, path, turn > 0 ? "#f7dcae" : "#e4bd84");
    scribble(ctx, env, path, turn > 0 ? INK.kraft : INK.kraftDark, 13, 4, turn > 0 ? 24 : -24);
    outline(ctx, env, (v) => trace(pen, shape, v), INK.graphite, 4.2);
  };

  if (turn <= 0) flap();

  if (item.open > 0.5 || item.rise > 0) {
    const inset = w * 0.055;
    const top = lerp(h * 0.1, h * 0.1 - letter, item.rise);
    const sheet = ring([
      [inset, top + 2],
      [w - inset, top],
      [w - inset - 2, h - 8],
      [inset + 1, h - 8],
    ]);
    const path = trace(pen, sheet, env.frame);
    solid(ctx, path, INK.page);
    ctx.save();
    ctx.clip(path);
    const j = item.jitter[env.frame % VARIANTS];
    ctx.strokeStyle = "#bcd4ee";
    ctx.lineWidth = 1.8 * env.lw;
    ctx.beginPath();
    for (let y = top + 38, k = 0; y < h; y += 34, k += 3) {
      ctx.moveTo(inset, y + j[k % 200] * 3);
      ctx.quadraticCurveTo(w / 2, y + j[(k + 1) % 200] * 7, w - inset, y + j[(k + 2) % 200] * 3);
    }
    ctx.stroke();
    ctx.restore();
    outline(ctx, env, (v) => trace(pen, sheet, v), INK.graphite, 4);
  }

  const pocket = ring([
    [1, h * 0.14],
    [w * 0.47, h * 0.56],
    [w * 0.53, h * 0.56],
    [w, h * 0.13],
    [w, h - 1],
    [2, h],
  ]);
  const front = trace(pen, pocket, env.frame);
  solid(ctx, front, "#f7dcae");
  scribble(ctx, env, front, INK.kraft, 15, 5, -32);
  outline(ctx, env, (v) => trace(pen, pocket, v), INK.graphite, 4.6);

  if (turn > 0) flap();

  /* Segel lilin ikut tutupnya: terlihat selama tutup belum tegak. */
  const seal = 1 - segment(item.open, 0.1, 0.4);
  if (seal > 0.02) {
    const r = Math.min(w, h) * 0.085 * seal;
    const j = item.jitter[env.frame % VARIANTS];
    const cx = w / 2;
    const cy = flapH * turn - r * 0.2;
    const wax = new Path2D();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rr = r * (1 + j[(i % 14) + 40] * 0.28);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i) wax.lineTo(x, y);
      else wax.moveTo(x, y);
    }
    solid(ctx, wax, INK.red);
    ctx.strokeStyle = INK.appleDark;
    ctx.lineWidth = 3.2 * env.lw;
    ctx.stroke(wax);
  }
}
