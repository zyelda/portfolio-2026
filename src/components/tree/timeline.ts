/*
  Satu garis waktu gulir untuk seluruh halaman. Setiap "beat" punya dua
  bagian: move (kamera berpindah dan benda bergerak) lalu hold (kamera
  diam di satu tempat supaya isinya bisa dibaca). Panjangnya dalam satuan
  tinggi layar. File ini murni, dipakai engine dan komponen React.
*/

export type BeatId =
  | "intro"
  | "book"
  | "study"
  | "path"
  | "repos"
  | "certs"
  | "music"
  | "coding"
  | "photo1"
  | "photo2"
  | "photo3"
  | "photo4"
  | "photo5"
  | "guest"
  | "wall"
  | "bird"
  | "social"
  | "contact"
  | "end";

type BeatDef = { id: BeatId; move: number; hold: number };

export const BEATS: BeatDef[] = [
  { id: "intro", move: 0, hold: 4 },
  { id: "book", move: 1.5, hold: 0.9 },
  { id: "study", move: 0.9, hold: 0.9 },
  { id: "path", move: 1.5, hold: 0.9 },
  { id: "repos", move: 1.2, hold: 1 },
  { id: "certs", move: 1, hold: 0.8 },
  { id: "music", move: 1, hold: 0.8 },
  { id: "coding", move: 0.9, hold: 0.8 },
  { id: "photo1", move: 1, hold: 0.5 },
  { id: "photo2", move: 0.55, hold: 0.45 },
  { id: "photo3", move: 0.55, hold: 0.45 },
  { id: "photo4", move: 0.55, hold: 0.45 },
  { id: "photo5", move: 0.55, hold: 0.5 },
  { id: "guest", move: 1, hold: 1 },
  { id: "wall", move: 0.8, hold: 0.8 },
  { id: "bird", move: 1.2, hold: 1 },
  { id: "social", move: 1, hold: 0.8 },
  { id: "contact", move: 2.6, hold: 1 },
  { id: "end", move: 1, hold: 0.6 },
];

export const BEAT_INDEX = Object.fromEntries(BEATS.map((b, i) => [b.id, i])) as Record<BeatId, number>;

type Span = {
  id: BeatId;
  index: number;
  start: number;
  moveEnd: number;
  end: number;
  /* Titik istirahat di dalam hold (0..1), dipakai untuk snap gulir. */
  rests: number[];
};

export type Plan = { spans: Span[]; total: number; H: number };

/* skip: adegan yang belum punya isi (misalnya belum ada catatan) dilewati. */
type HoldTweak = { scale?: number; rests?: number[]; skip?: boolean };

export function buildPlan(H: number, reduced: boolean, tweak: (id: BeatId) => HoldTweak | undefined): Plan {
  const spans: Span[] = [];
  let y = 0;
  BEATS.forEach((beat, index) => {
    const extra = tweak(beat.id);
    let move = beat.move;
    let hold = beat.hold * (extra?.scale ?? 1);
    if (extra?.skip) {
      spans.push({ id: beat.id, index, start: y, moveEnd: y, end: y, rests: [] });
      return;
    }
    if (reduced) {
      move = index === 0 ? 0 : 0.5;
      hold = index === 0 ? 0.6 : Math.max(0.6, hold * 0.8);
    }
    const start = y;
    const moveEnd = start + move * H;
    const end = moveEnd + hold * H;
    spans.push({ id: beat.id, index, start, moveEnd, end, rests: extra?.rests ?? [0.5] });
    y = end;
  });
  return { spans, total: y, H };
}

export type Located = { span: Span; phase: "move" | "hold"; t: number };

export function locate(plan: Plan, y: number): Located {
  const { spans } = plan;
  for (const span of spans) {
    if (y < span.end) {
      if (y < span.moveEnd) {
        return { span, phase: "move", t: Math.max(0, (y - span.start) / Math.max(1, span.moveEnd - span.start)) };
      }
      return { span, phase: "hold", t: (y - span.moveEnd) / Math.max(1, span.end - span.moveEnd) };
    }
  }
  const last = spans[spans.length - 1];
  return { span: last, phase: "hold", t: 1 };
}

export function restY(plan: Plan, id: BeatId, which = 0) {
  const span = plan.spans[BEAT_INDEX[id]];
  if (!span.rests.length) return span.end;
  const t = span.rests[Math.min(which, span.rests.length - 1)];
  return span.moveEnd + (span.end - span.moveEnd) * t;
}
