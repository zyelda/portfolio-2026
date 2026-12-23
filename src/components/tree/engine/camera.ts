import { lerp } from "./math";

/* Persegi di dunia gambar: titik kiri atas, lebar, tinggi. */
export type Box = { x: number; y: number; w: number; h: number };
type Rect = { cx: number; cy: number; w: number; h: number };
type Area = { x: number; y: number; w: number; h: number };
export type Cam = { rect: Rect; area: Area };

export function fit(cam: Cam) {
  const { rect, area } = cam;
  const s = Math.min(area.w / rect.w, area.h / rect.h);
  return { s, tx: area.x + area.w / 2 - rect.cx * s, ty: area.y + area.h / 2 - rect.cy * s };
}

/*
  Perpindahan kamera: pusat bergerak lurus, ukuran berubah secara
  geometris (zoom terasa rata), dan untuk jarak jauh kamera sedikit
  mundur di tengah jalan supaya penonton melihat dari mana ke mana.
  Ide ini dari van Wijk dan Nuij, "Smooth and efficient zooming and panning".
*/
export function mixCam(a: Cam, b: Cam, t: number, dipScale = 1): Cam {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const dist = Math.hypot(a.rect.cx - b.rect.cx, a.rect.cy - b.rect.cy);
  const size = Math.max(Math.min(a.rect.w, b.rect.w, a.rect.h * 1.6, b.rect.h * 1.6), 1);
  const dip = Math.min(0.9, Math.max(0, (dist / size - 0.35) * 0.32)) * dipScale;
  const grow = 1 + dip * Math.sin(Math.PI * t);
  const geo = (x: number, y: number) => Math.exp(lerp(Math.log(x), Math.log(y), t));
  /* Pusat mengikuti skala: saat zoom besar, pusat bergerak lebih awal pada
     skala kecil sehingga titik tujuan tidak "lari" keluar layar. */
  const wa = a.rect.w;
  const wb = b.rect.w;
  const k = Math.abs(wa - wb) < 1e-3 ? t : (geo(wa, wb) - wa) / (wb - wa);
  const u = lerp(t, k, 0.5);
  return {
    rect: {
      cx: lerp(a.rect.cx, b.rect.cx, u),
      cy: lerp(a.rect.cy, b.rect.cy, u),
      w: geo(a.rect.w, b.rect.w) * grow,
      h: geo(a.rect.h, b.rect.h) * grow,
    },
    area: {
      x: lerp(a.area.x, b.area.x, t),
      y: lerp(a.area.y, b.area.y, t),
      w: lerp(a.area.w, b.area.w, t),
      h: lerp(a.area.h, b.area.h, t),
    },
  };
}

export function union(boxes: Box[]): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export type Frame = {
  /* Kotak-kotak yang harus terbaca. */
  boxes: Box[];
  /* Piksel per satuan dunia agar papan tampil di ukuran aslinya. */
  native: number;
  /* Kotak tambahan yang sebaiknya ikut terlihat bila muat. */
  context?: Box;
  /* Batas bawah skala relatif terhadap ukuran asli sebelum kamera memilih menggeser. */
  minRatio?: number;
};

/*
  Menghasilkan satu atau beberapa posisi kamera untuk sebuah adegan.
  Bila semua papan muat di layar pada ukuran yang terbaca, hasilnya satu
  posisi. Bila tidak (layar sempit), kamera berhenti di setiap papan
  bergantian, dan papan yang lebih tinggi dari layar dibaca dari atas ke bawah.
*/
export function frameStops(frame: Frame, W: number, H: number): Cam[] {
  const area: Area = { x: 0, y: 0, w: W, h: H };
  const mx = W < 640 ? 12 : 44;
  const myTop = H < 700 ? 18 : 40;
  const my = myTop;
  const availW = Math.max(80, W - mx * 2);
  const availH = Math.max(80, H - my * 2);
  const minRatio = frame.minRatio ?? 0.8;
  const camAt = (cx: number, cy: number, s: number): Cam => ({ rect: { cx, cy, w: W / s, h: H / s }, area });

  const fitOf = (b: Box) => Math.min(availW / b.w, availH / b.h);
  const main = union(frame.boxes);

  if (frame.context) {
    const all = union([main, frame.context]);
    const s = Math.min(frame.native, fitOf(all));
    if (s >= frame.native * minRatio) return [camAt(all.x + all.w / 2, all.y + all.h / 2, s)];
  }
  {
    const s = Math.min(frame.native, fitOf(main));
    if (s >= frame.native * minRatio) return [camAt(main.x + main.w / 2, main.y + main.h / 2, s)];
  }

  /* Geser per papan. Skala sama untuk semua berhenti supaya tidak naik turun. */
  const s = Math.min(frame.native, ...frame.boxes.map((b) => availW / b.w));
  const stops: Cam[] = [];
  for (const b of frame.boxes) {
    const cx = b.x + b.w / 2;
    if (b.h * s <= availH) {
      stops.push(camAt(cx, b.y + b.h / 2, s));
    } else {
      const half = (H / 2 - my) / s;
      stops.push(camAt(cx, b.y + half, s));
      stops.push(camAt(cx, b.y + b.h - half, s));
    }
  }
  return stops;
}

/* Waktu di dalam hold dibagi rata ke setiap posisi; di antara posisi kamera meluncur pelan. */
export function panAt(stops: Cam[], t: number, ease: (v: number) => number): Cam {
  if (stops.length === 1) return stops[0];
  const k = stops.length;
  const u = Math.min(k - 1, Math.max(0, t * k - 0.5));
  const i = Math.min(k - 2, Math.floor(u));
  const f = u - i;
  const g = ease(Math.min(1, Math.max(0, (f - 0.2) / 0.6)));
  return mixCam(stops[i], stops[i + 1], g, 0.4);
}

export function restsOf(count: number) {
  return Array.from({ length: count }, (_, i) => (i + 0.5) / count);
}
