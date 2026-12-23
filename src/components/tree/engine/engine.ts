import { INK } from "./palette";
import {
  IDENTITY,
  clamp01,
  easeInOut,
  easeOut,
  easeOutBack,
  lerp,
  mul,
  mulberry32,
  rot,
  sc,
  segment,
  tr,
  type Mat,
  type P,
} from "./math";
import { drawSketch, grainTile, GRAIN_SIZE, resetHatchBudget, type Sketch } from "./sketch";
import { buildTree, clumpCenter, limbPoint, poseLimbs, type Limb, type TreeModel } from "./tree";
import { grassPaths, groundLineSketch } from "./ground";
import { drawFigure, drawGrip, drawHeadset, makeFigure, type Figure } from "./figures";
import { bookFaces, drawBook, type PageId } from "./book";
import { drawDoodle } from "./doodles";
import { drawInk, mendPicture, poseInk, readInk, styleInk, type InkEnv, type InkItem } from "./ink";
import {
  FALL_LEAVES,
  MAILBOX,
  birdSketch,
  drawMusicNote,
  flowerSketch,
  fruitSketch,
  kiteSketch,
  mailboxSketches,
  nestSketch,
  paperSketch,
  postSketch,
  seatSketch,
  snailSketch,
} from "./props";
import type { SceneState } from "../scene-store";
import { BEATS, BEAT_INDEX, buildPlan, locate, restY, type BeatId, type Located, type Plan } from "../timeline";
import { fit, frameStops, mixCam, panAt, restsOf, union, type Box, type Cam, type Frame } from "./camera";
import {
  BOOK_HELD_Y,
  BOOK_K,
  BOY_X,
  ENVELOPE_STRINGS,
  ENVELOPE_TS,
  FRUIT_R,
  GIRL_X,
  GUIDE_POST_X,
  GUIDE_START_X,
  GUIDE_STOP_X,
  MAILBOX_X,
  MAIL_HELD_Y,
  MAIL_KID_X,
  MAIL_WORLD,
  PAGE_W,
  PAGE_WORLD,
  PHOTO_US,
  POST_X,
  fruitSpots,
  fruitWorld,
  slotWorld,
  staticSpec,
} from "./world";

type Leaf = { x: number; y: number; rot: number; spin: number; kind: number; size: number; landed: number; phase: number };
type Note = { x: number; y: number; t0: number; double: boolean; color: string; drift: number };
type Gust = { x: number; y: number; len: number; t0: number; dir: number };

type BoardRec = {
  id: string;
  el: HTMLElement;
  w: number;
  h: number;
  pans: Box[];
  last: string;
  shown: boolean;
  inks: InkItem[];
  /* Isi papan berubah dan elemennya perlu diukur ulang. */
  stale: boolean;
  watcher: MutationObserver;
  /* Posisi di frame ini, dipakai kanvas dan elemen HTML-nya. */
  stamp: number;
  mat: Mat;
  k: number;
  visible: boolean;
  boil: string;
  late: string;
};

/* Penempatan papan: titik tumpu (fx, fy pecahan ukuran papan) di (x, y) dunia. */
type Place = { x: number; y: number; k: number; fx: number; fy: number; rot: number; scale: number };

/* Yang sama untuk semua benda dalam satu frame. */
type Shot = { cam: Cam; at: Located; frame: number; lw: number; t: number; moving: boolean; gust: number };

type EngineHooks = {
  onWind: (on: boolean) => void;
  onBeat: (beat: BeatId) => void;
  onReady: () => void;
};

const FRUIT_COLORS: [string, string][] = [
  ["#8a63c9", "#3d2a63"],
  ["#2f7fd6", "#0b3f7a"],
  ["#f0609a", "#962054"],
  ["#2ec4be", "#146b68"],
  ["#4a5fe0", "#1c2f80"],
];

const PHOTO_WORLD = 40;
const ENVELOPE_WORLD = 44;
const PAPER_WORLD = 100;
const PAPER_TOP = -268;
const CERT_LABEL_WORLD = 62;
/* Lebar bagian buah di papan fruit0..4, piksel; di bawahnya ada nama akunnya. */
const FRUIT_PX = 100;
const DOOR_OPEN = -0.2;
const SOCIAL_ICONS = ["github", "linkedin", "instagram", "tiktok", "facebook"];

/* Awan, tombol, dan papan nama hanya ada selama adegannya; benda lain tetap di tempat setelah muncul. */
const PASSING = new Set(["music", "listen", "guest", "stick", "bird", "birdsay", "social", "certs"]);

function growth(p: number, reduced: boolean) {
  if (reduced) return { g: 1, S: 1 };
  const k = easeInOut(segment(p, 0.02, 0.6));
  return { g: lerp(0.5, 1, k), S: lerp(0.26, 1, k) };
}

function windAt(t: number) {
  const base = 0.5 * Math.sin(t * 0.8) + 0.3 * Math.sin(t * 1.9 + 1.3) + 0.2 * Math.sin(t * 3.1 + 0.4);
  const gust = Math.pow(Math.max(0, Math.sin(t * 0.21 + 0.5)), 3);
  return { sway: base * (0.55 + 0.7 * gust) + 0.35 * gust, gust };
}

function quad(a: P, c: P, b: P, u: number): P {
  return {
    x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
    y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
  };
}

function quadSlope(a: P, c: P, b: P, u: number) {
  return Math.atan2(2 * (1 - u) * (c.y - a.y) + 2 * u * (b.y - c.y), 2 * (1 - u) * (c.x - a.x) + 2 * u * (b.x - c.x));
}

function offsetWithin(el: HTMLElement, root: HTMLElement): Box {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

const POKES = ["pointerover", "pointerout", "pointerdown", "pointerup", "focusin", "focusout", "load", "loadeddata"] as const;

export class TreeEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private spacer: HTMLElement;
  private state: SceneState;
  private hooks: EngineHooks;
  private dpr = 1;
  private W = 1;
  private H = 1;
  private narrow = false;
  private raf = 0;
  private lastNow = 0;
  private lastDraw = 0;
  private pending = 0;
  private sim = 0;
  private lastSignature = "";
  private grain: CanvasPattern | null = null;
  private shot: Shot | null = null;
  private stamp = 0;
  /* Sorotan dan tekanan tombol digambar di kanvas, jadi kanvas perlu hidup sebentar setelah penunjuk bergerak. */
  private pokedUntil = 0;

  private plan: Plan | null = null;
  private planVersion = 0;
  private stops: Partial<Record<BeatId, Cam[]>> = {};
  private sy = -1;
  private flight: { from: Cam; t0: number; dur: number } | null = null;
  private lastCam: Cam | null = null;
  /*
    Selama kamera bergerak, papan dijadikan layer GPU (will-change) supaya
    tidak dilukis ulang tiap frame. Begitu kamera diam, kelas dilepas dan
    browser melukis ulang papan dengan tajam di skala akhirnya.
  */
  private stillSince = 0;
  private layersOn = false;
  private beat: BeatId | null = null;
  private boards = new Map<string, BoardRec>();
  private observer: ResizeObserver;
  private rebuildQueued = 0;
  private markers: HTMLElement[] = [];
  private ready = false;
  private certZoom = 0;
  private certFocus = -1;
  private headset = 0;
  /* Headset baru dipasang setelah kamera sampai di ayunan, supaya geraknya terlihat. */
  private musicSeen = false;
  private swingRest = 0;
  private flap = 0;
  private filled = "";

  private model: TreeModel;
  private mats: Mat[] = [];
  private eff: number[] = [];
  private restMats: Mat[] = [];

  private groundLine: Sketch;
  private grass: Path2D[];
  private seat: Sketch;
  private nest: Sketch;
  private bird: Sketch;
  private kite: Sketch;
  private post: Sketch;
  private snail: Sketch;
  private flowers: Sketch[];
  private mailbox: ReturnType<typeof mailboxSketches>;
  private paper: Sketch;
  private fruits: Sketch[];
  private fig: Record<string, Figure>;

  private leaves: Leaf[] = [];
  private groundLeaves: Leaf[] = [];
  private leafClock = 0;
  private notes: Note[] = [];
  private noteClock = 0;
  private gusts: Gust[] = [];
  private gustCooldown = 0;
  private kidsStart: number | null = null;
  private kidsPlayed = false;
  private windShown = false;

  /* Posisi benda yang bergerak, ditulis saat menggambar dan dibaca saat menempatkan papan. */
  private live = {
    env: [] as { x: number; y: number; rot: number }[],
    certLabel: { x: 0, y: 0, rot: 0 },
    photos: [] as { x: number; y: number; rot: number }[],
    fruits: [] as { x: number; y: number; rot: number; k: number }[],
    paper: { x: 0, y: PAPER_TOP, rot: 0 },
    book: { x: GUIDE_STOP_X, y: BOOK_HELD_Y, rot: 0, scale: 1, fx: 0.75, cover: 0, leaf: 0 },
    mail: { x: MAIL_KID_X, y: MAIL_HELD_Y, rot: 0, scale: 1, open: 0, rise: 0, late: 0, shown: false },
    birdHead: { x: 0, y: 0 } as P,
  };

  constructor(canvas: HTMLCanvasElement, spacer: HTMLElement, state: SceneState, hooks: EngineHooks) {
    this.canvas = canvas;
    this.spacer = spacer;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D tidak tersedia");
    this.ctx = ctx;
    this.state = state;
    this.hooks = hooks;

    this.model = buildTree();
    poseLimbs(this.model.limbs, IDENTITY, 1, () => 0, this.restMats, []);

    this.groundLine = groundLineSketch();
    this.grass = grassPaths();
    this.seat = seatSketch();
    this.nest = nestSketch();
    this.bird = birdSketch();
    this.kite = kiteSketch();
    this.post = postSketch(362, 830, 14);
    this.snail = snailSketch();
    this.flowers = [INK.pink, INK.yellow, INK.purple, INK.red, INK.orange].map((c, i) => flowerSketch(c, 840 + i * 7));
    this.mailbox = mailboxSketches();
    this.paper = paperSketch(870);
    this.fruits = FRUIT_COLORS.map(([fill, line], i) => fruitSketch(fill, line, 880 + i * 9, FRUIT_R));

    this.fig = {
      guide: makeFigure({ kind: "boy", shirt: INK.blue, pants: "#5c5650", hair: "#2e2a27", hairStyle: "short", height: 96 }),
      girl: makeFigure({ kind: "girl", shirt: INK.red, pants: INK.red, hair: "#3a2a20", hairStyle: "pigtails", height: 80, bow: INK.yellow }),
      boy: makeFigure({ kind: "boy", shirt: INK.teal, pants: "#7a5236", hair: "#3a2a20", hairStyle: "spiky", height: 90 }),
      swingKid: makeFigure({ kind: "boy", shirt: INK.yellow, pants: INK.blue, hair: "#2e2a27", hairStyle: "spiky", height: 84 }),
      branchKid: makeFigure({ kind: "girl", shirt: INK.purple, pants: INK.purple, hair: "#6b3f1f", hairStyle: "bob", height: 80 }),
      walkGirl: makeFigure({ kind: "girl", shirt: INK.pink, pants: INK.pink, hair: "#4a2e1c", hairStyle: "bob", height: 90 }),
      walkBoy: makeFigure({ kind: "boy", shirt: INK.teal, pants: INK.yellow, hair: "#2e2a27", hairStyle: "spiky", height: 72 }),
      kiteKid: makeFigure({ kind: "boy", shirt: INK.orange, pants: INK.purple, hair: "#3a2a20", hairStyle: "short", height: 88 }),
    };

    const rng = mulberry32(919);
    for (let i = 0; i < 12; i++) {
      this.groundLeaves.push({
        x: -520 + rng() * 1040,
        y: -1 - rng() * 2,
        rot: (rng() - 0.5) * 2.6,
        spin: 0,
        kind: Math.floor(rng() * 4),
        size: 0.9 + rng() * 0.4,
        landed: -9999,
        phase: rng(),
      });
    }

    this.observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        for (const rec of this.boards.values()) {
          if (rec.el === entry.target) this.measure(rec);
        }
      }
      this.queueRebuild();
    });

    this.grain = ctx.createPattern(grainTile(), "repeat");
    this.resize();
    document.addEventListener("focusin", this.onFocusIn);
    for (const name of POKES) document.addEventListener(name, this.poke, true);
  }

  registerBoard(id: string, el: HTMLElement) {
    const old = this.boards.get(id);
    if (old?.el === el) return;
    if (old) this.drop(old);
    const rec: BoardRec = {
      id,
      el,
      w: 1,
      h: 1,
      pans: [],
      last: "",
      shown: false,
      inks: [],
      stale: false,
      watcher: new MutationObserver(() => {
        rec.stale = true;
        this.lastSignature = "";
      }),
      stamp: -1,
      mat: IDENTITY,
      k: 1,
      visible: false,
      boil: "",
      late: "",
    };
    this.boards.set(id, rec);
    el.style.transformOrigin = "0 0";
    this.measure(rec);
    this.observer.observe(el);
    rec.watcher.observe(el, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-ink", "data-tilt", "data-value", "data-color", "class", "src"],
    });
    this.queueRebuild();
  }

  unregisterBoard(id: string) {
    const rec = this.boards.get(id);
    if (!rec) return;
    this.drop(rec);
    this.boards.delete(id);
    this.queueRebuild();
  }

  private drop(rec: BoardRec) {
    this.observer.unobserve(rec.el);
    rec.watcher.disconnect();
  }

  private measure(rec: BoardRec) {
    rec.stale = false;
    rec.w = Math.max(1, rec.el.offsetWidth);
    rec.h = Math.max(1, rec.el.offsetHeight);
    rec.pans = Array.from(rec.el.querySelectorAll<HTMLElement>("[data-pan]")).map((child) => offsetWithin(child, rec.el));
    rec.inks = readInk(rec.el, rec.inks);
  }

  private poke = () => {
    this.pokedUntil = performance.now() + 500;
  };

  private queueRebuild() {
    if (this.rebuildQueued) return;
    this.rebuildQueued = requestAnimationFrame(() => {
      this.rebuildQueued = 0;
      this.rebuild();
    });
  }

  beatOfBoard(id: string): BeatId {
    if (id.startsWith("env") || id === "certs") return "certs";
    if (id.startsWith("fruit")) return "social";
    if (id === "birdsay") return "bird";
    if (id === "listen") return "music";
    if (id === "stick") return "guest";
    return (BEATS.find((b) => b.id === id)?.id ?? "book") as BeatId;
  }

  scrollToBeat(id: BeatId, which = 0) {
    if (!this.plan) return;
    const top = id === "intro" ? 0 : restY(this.plan, id, which);
    window.scrollTo({ top, behavior: "instant" });
  }

  private onFocusIn = (event: FocusEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target || !this.plan) return;
    const boardEl = target.closest<HTMLElement>("[data-board]");
    if (!boardEl) return;
    const beatEl = target.closest<HTMLElement>("[data-beat]");
    const beat = (beatEl?.dataset.beat ?? this.beatOfBoard(boardEl.dataset.board ?? "")) as BeatId;
    if (!(beat in BEAT_INDEX)) return;
    const stops = this.stops[beat] ?? [];
    let which = 0;
    const rec = this.boards.get(boardEl.dataset.board ?? "");
    const place = rec ? this.restPlace(rec.id) : null;
    if (rec && place && stops.length > 1) {
      const box = offsetWithin(target, rec.el);
      const wx = place.x + (box.x + box.w / 2 - place.fx * rec.w) * place.k;
      const wy = place.y + (box.y + box.h / 2 - place.fy * rec.h) * place.k;
      let best = Infinity;
      stops.forEach((cam, i) => {
        const d = Math.hypot(cam.rect.cx - wx, (cam.rect.cy - wy) * 1.4);
        if (d < best) {
          best = d;
          which = i;
        }
      });
    }
    const at = locate(this.plan, window.scrollY);
    if (at.span.id === beat && at.phase === "hold") {
      const k = stops.length || 1;
      const current = Math.min(k - 1, Math.max(0, Math.round(at.t * k - 0.5)));
      if (current === which) return;
    }
    this.scrollToBeat(beat, which);
  };

  /* Siklus hidup */

  start() {
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.rebuildQueued);
    this.observer.disconnect();
    this.boards.forEach((rec) => this.drop(rec));
    document.removeEventListener("focusin", this.onFocusIn);
    for (const name of POKES) document.removeEventListener(name, this.poke, true);
    this.markers.forEach((m) => m.remove());
    document.documentElement.classList.remove("tree-snap");
    document.documentElement.classList.remove("tree-moving");
  }

  invalidate() {
    this.lastSignature = "";
    this.boards.forEach((rec) => (rec.stale = true));
    this.queueRebuild();
  }

  resize() {
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    const cw = Math.round(w * this.dpr);
    const ch = Math.round(h * this.dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.narrow = this.W < 760 || this.W / this.H < 0.95;
    this.lastSignature = "";
    this.queueRebuild();
  }

  /* Rencana gulir */

  private rebuild() {
    const old = this.plan;
    const oldAt = old ? locate(old, window.scrollY) : null;

    this.boards.forEach((rec) => rec.stale && this.measure(rec));
    for (const beat of BEATS) {
      this.stops[beat.id] = this.computeStops(beat.id);
    }
    const plan = buildPlan(this.H, this.state.reduced, (id) => {
      const count = this.stops[id]?.length ?? 1;
      if (id === "intro") return undefined;
      if (!this.hasContent(id)) return { skip: true };
      return { scale: 1 + (count - 1) * 0.7, rests: restsOf(count) };
    });
    this.plan = plan;
    this.planVersion++;
    this.spacer.style.height = `${Math.round(plan.total + this.H)}px`;
    this.placeMarkers(plan);

    if (oldAt && old && Math.abs(old.total - plan.total) > 1) {
      const span = plan.spans[oldAt.span.index];
      const y =
        oldAt.phase === "move"
          ? span.start + (span.moveEnd - span.start) * oldAt.t
          : span.moveEnd + (span.end - span.moveEnd) * oldAt.t;
      if (Math.abs(y - window.scrollY) > 2) {
        window.scrollTo({ top: y, behavior: "instant" });
        this.sy = y;
      }
    }
    this.lastSignature = "";
    if (!this.ready) {
      this.ready = true;
      this.hooks.onReady();
    }
  }

  /* Adegan tanpa isi dilewati: dinding tanpa catatan dan slot foto yang kosong. */
  private hasContent(id: BeatId) {
    if (id === "wall") return this.state.noteCount > 0;
    if (id.startsWith("photo")) {
      const mask = this.state.photoMask;
      const slot = Number(id.slice(5)) - 1;
      return mask ? (mask & (1 << slot)) !== 0 : slot === 2;
    }
    return true;
  }

  private neighbor(id: BeatId, step: 1 | -1): BeatId {
    let i = BEAT_INDEX[id] + step;
    while (i > 0 && i < BEATS.length - 1 && !this.hasContent(BEATS[i].id)) i += step;
    return BEATS[Math.min(BEATS.length - 1, Math.max(0, i))].id;
  }

  private firstPhoto(): BeatId {
    return this.hasContent("photo1") ? "photo1" : this.neighbor("photo1", 1);
  }

  private placeMarkers(plan: Plan) {
    if (this.state.reduced) {
      this.markers.forEach((m) => m.remove());
      this.markers = [];
      document.documentElement.classList.remove("tree-snap");
      return;
    }
    const ys: number[] = [0];
    for (const span of plan.spans) {
      if (span.id === "intro") continue;
      for (const r of span.rests) ys.push(span.moveEnd + (span.end - span.moveEnd) * r);
    }
    while (this.markers.length < ys.length) {
      const m = document.createElement("div");
      m.className = "snap-mark";
      m.setAttribute("aria-hidden", "true");
      this.spacer.appendChild(m);
      this.markers.push(m);
    }
    while (this.markers.length > ys.length) this.markers.pop()?.remove();
    ys.forEach((y, i) => (this.markers[i].style.top = `${Math.round(y)}px`));
    document.documentElement.classList.add("tree-snap");
  }

  /* Tempat papan */

  private restPoint(id: string, t: number) {
    return limbPoint(this.model.limbs, this.restMats, this.model.byId[id], t);
  }

  private clothesline(mats: Mat[]) {
    const a = limbPoint(this.model.limbs, mats, this.model.byId.notes, 0.6);
    const b = limbPoint(this.model.limbs, mats, this.model.byId.swing, 0.45);
    const c = { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 66 };
    return { a, b, c };
  }

  private fruitRest(i: number): P {
    const spot = fruitSpots(this.narrow)[i];
    const p = this.restPoint(spot.limb, spot.t);
    return { x: p.x, y: p.y + spot.hang };
  }

  private envRest(i: number): P {
    const p = this.restPoint("signs", ENVELOPE_TS[i]);
    return { x: p.x, y: p.y + ENVELOPE_STRINGS[i] };
  }

  private paperRest(): P {
    return this.restPoint("trunk", -PAPER_TOP / 460);
  }

  private restPlace(id: string): Place | null {
    const rec = this.boards.get(id);
    if (!rec) return null;
    const spec = staticSpec(id, this.narrow);
    if (spec) return { x: spec.x, y: spec.y, k: spec.world / rec.w, fx: spec.fx, fy: spec.fy, rot: 0, scale: 1 };
    if (id === "book") return { x: GUIDE_STOP_X, y: BOOK_HELD_Y, k: BOOK_K, fx: 0.5, fy: 0.5, rot: 0, scale: 1 };
    if (id === "repos") {
      const p = this.paperRest();
      return { x: p.x, y: p.y, k: PAPER_WORLD / rec.w, fx: 0.5, fy: 0, rot: 0, scale: 1 };
    }
    if (id === "certs") {
      const p = this.restPoint("signs", 0.03);
      return { x: p.x, y: p.y + 24, k: CERT_LABEL_WORLD / rec.w, fx: 0.5, fy: 0, rot: 0, scale: 1 };
    }
    if (id.startsWith("env")) {
      const p = this.envRest(Number(id.slice(3)));
      return { x: p.x, y: p.y, k: ENVELOPE_WORLD / rec.w, fx: 0.5, fy: 0, rot: 0, scale: 1 };
    }
    if (id.startsWith("photo")) {
      const i = Number(id.slice(5)) - 1;
      const { a, b, c } = this.clothesline(this.restMats);
      const p = quad(a, c, b, PHOTO_US[i]);
      return { x: p.x, y: p.y - 3, k: PHOTO_WORLD / rec.w, fx: 0.5, fy: 0, rot: 0, scale: 1 };
    }
    if (id.startsWith("fruit")) {
      const p = this.fruitRest(Number(id.slice(5)));
      return { x: p.x, y: p.y, k: fruitWorld(this.narrow) / FRUIT_PX, fx: 0.5, fy: FRUIT_PX / 2 / rec.h, rot: 0, scale: 1 };
    }
    if (id === "contact") {
      const pocket = rec.inks.find((item) => item.kind === "envelope");
      const fy = pocket ? (pocket.y + pocket.h / 2) / rec.h : 0.75;
      return { x: MAIL_KID_X, y: MAIL_HELD_Y, k: MAIL_WORLD / rec.w, fx: 0.5, fy, rot: 0, scale: 1 };
    }
    if (id === "end") {
      const e = this.endLayout(rec);
      return { x: e.cx, y: 24 / e.s, k: 1 / e.s, fx: 0.5, fy: 0, rot: 0, scale: 1 };
    }
    return null;
  }

  private boxOf(id: string): Box | null {
    const rec = this.boards.get(id);
    const place = this.restPlace(id);
    if (!rec || !place) return null;
    const w = rec.w * place.k;
    const h = rec.h * place.k;
    return { x: place.x - place.fx * w, y: place.y - place.fy * h, w, h };
  }

  private pansOf(id: string): Box[] {
    const rec = this.boards.get(id);
    const place = this.restPlace(id);
    if (!rec || !place) return [];
    if (!rec.pans.length) {
      const box = this.boxOf(id);
      return box ? [box] : [];
    }
    const x0 = place.x - place.fx * rec.w * place.k;
    const y0 = place.y - place.fy * rec.h * place.k;
    return rec.pans.map((p) => ({ x: x0 + p.x * place.k, y: y0 + p.y * place.k, w: p.w * place.k, h: p.h * place.k }));
  }

  private nativeOf(id: string, fallback: number) {
    const place = this.restPlace(id);
    return place ? 1 / place.k : fallback;
  }

  private endLayout(rec: BoardRec | undefined) {
    const boardH = rec ? rec.h : 70;
    const top = -1210;
    const left = this.narrow ? -440 : -700;
    const right = this.narrow ? 440 : 820;
    const mx = this.W < 640 ? 12 : 40;
    const s = Math.min((this.W - mx * 2) / (right - left), (this.H - 48 - boardH - 40) / -top);
    const cx = (left + right) / 2;
    const cy = top + (this.H / 2 - 28) / s;
    return { s, cx, cy };
  }

  private computeStops(id: BeatId): Cam[] {
    const W = this.W;
    const H = this.H;
    const area = { x: 0, y: 0, w: W, h: H };
    const frame = (f: Frame | null, fallback: Box): Cam[] =>
      f && f.boxes.length ? frameStops(f, W, H) : frameStops({ boxes: [fallback], native: 2 }, W, H);

    switch (id) {
      case "intro":
        return [this.introCam(1)];
      case "book":
      case "study":
        return frame(
          { boxes: this.pansOf("book"), native: 1 / BOOK_K },
          { x: GUIDE_STOP_X - PAGE_WORLD, y: BOOK_HELD_Y - 18, w: PAGE_WORLD * 2, h: 36 }
        );
      case "path":
        return frame({ boxes: this.pansOf("path"), native: this.nativeOf("path", 3) }, { x: POST_X - 100, y: -340, w: 200, h: 180 });
      case "repos": {
        const box = this.boxOf("repos");
        return frame(box ? { boxes: [box], native: this.nativeOf("repos", 4) } : null, { x: -50, y: PAPER_TOP, w: 100, h: 130 });
      }
      case "certs": {
        const boxes = [0, 1, 2, 3].map((i) => this.boxOf(`env${i}`)).filter((b): b is Box => !!b);
        const label = this.boxOf("certs");
        if (label) boxes.unshift(label);
        return frame(
          boxes.length ? { boxes, native: this.nativeOf("env0", 5.9), minRatio: 0.7 } : null,
          { x: -360, y: -660, w: 240, h: 110 }
        );
      }
      case "music": {
        const boxes = ["music", "listen"].map((b) => this.boxOf(b)).filter((b): b is Box => !!b);
        /* Di layar sempit cukup anak dan dudukan ayunan, supaya awan dan anak muat di satu layar. */
        const swing = this.narrow ? { x: 116, y: -210, w: 84, h: 100 } : { x: 104, y: -236, w: 164, h: 140 };
        return frame(boxes.length ? { boxes: [union(boxes)], native: this.nativeOf("music", 2.9), context: swing, minRatio: 0.75 } : null, swing);
      }
      case "coding": {
        const box = this.boxOf("coding");
        const mailbox = { x: MAILBOX_X - 42, y: -MAILBOX.postH - MAILBOX.h - 8, w: 88, h: MAILBOX.postH + MAILBOX.h + 12 };
        return frame(box ? { boxes: [box], native: this.nativeOf("coding", 7), context: mailbox, minRatio: 0.7 } : null, mailbox);
      }
      case "photo1":
      case "photo2":
      case "photo3":
      case "photo4":
      case "photo5": {
        const box = this.boxOf(id);
        if (!box) return frame(null, { x: -60, y: -330, w: 120, h: 70 });
        const native = this.nativeOf(id, 7);
        if (!this.state.photoMask) {
          const all = PHOTO_US.map((_, i) => this.boxOf(`photo${i + 1}`)).filter((b): b is Box => !!b);
          return frameStops({ boxes: [box], native, context: union(all), minRatio: 0.5 }, W, H);
        }
        return frameStops({ boxes: [box], native, context: { x: box.x - 6, y: box.y - 10, w: box.w + 12, h: box.h + 14 } }, W, H);
      }
      case "guest": {
        const box = this.boxOf("guest");
        const sign = this.boxOf("stick");
        const kids = { x: GIRL_X - 26, y: -96, w: BOY_X - GIRL_X + 52, h: 100 };
        const context = sign ? union([kids, sign]) : kids;
        return frame(box ? { boxes: [box], native: this.nativeOf("guest", 2.9), context, minRatio: 0.55 } : null, kids);
      }
      case "wall": {
        const box = this.boxOf("wall");
        return frame(box ? { boxes: [box], native: this.nativeOf("wall", 3) } : null, { x: -60, y: -114, w: 120, h: 100 });
      }
      case "bird": {
        const boxes = ["birdsay", "bird"].map((b) => this.boxOf(b)).filter((b): b is Box => !!b);
        const birdBox = { x: -40, y: -1185, w: 80, h: 60 };
        return frame(boxes.length ? { boxes, native: this.nativeOf("birdsay", 2.6), context: birdBox, minRatio: 0.6 } : null, birdBox);
      }
      case "social": {
        const boxes = ["fruit0", "fruit1", "fruit2", "fruit3", "fruit4", "social"].map((b) => this.boxOf(b)).filter((b): b is Box => !!b);
        const crown = { x: -260, y: -980, w: 540, h: 480 };
        return frameStops({ boxes: [boxes.length ? union(boxes) : crown], native: 2.2, minRatio: 0.2 }, W, H);
      }
      case "contact": {
        const box = this.boxOf("contact");
        return frame(box ? { boxes: [box], native: this.nativeOf("contact", 16) } : null, { x: MAIL_KID_X - 14, y: -60, w: 28, h: 40 });
      }
      case "end": {
        const e = this.endLayout(this.boards.get("end"));
        return [{ rect: { cx: e.cx, cy: e.cy, w: W / e.s, h: H / e.s }, area }];
      }
    }
  }

  /* Kamera */

  private introCam(p: number): Cam {
    const { S } = growth(p, this.state.reduced);
    const portrait = this.W / this.H < 0.8;
    const treeH = 1220 * S;
    const h = treeH * 1.12 + 200 * (1 - S * 0.4);
    const crop = portrait ? lerp(1, 0.72, segment(S, 0.3, 0.7)) : 1;
    return {
      rect: { cx: lerp(0, -70, segment(p, 0.6, 0.9)), cy: -h * 0.34, w: h * 1.02 * crop, h },
      area: { x: 0, y: 0, w: this.W, h: this.H },
    };
  }

  private kidCam(x: number): Cam {
    return { rect: { cx: x, cy: -50, w: 100, h: 132 }, area: { x: 0, y: 0, w: this.W, h: this.H } };
  }

  private mailCam(): Cam {
    const scene = { x: MAIL_KID_X - 46, y: -MAILBOX.postH - MAILBOX.h - 14, w: MAILBOX_X - MAIL_KID_X + 96, h: MAILBOX.postH + MAILBOX.h + 22 };
    return frameStops({ boxes: [scene], native: 5.6, minRatio: 0.1 }, this.W, this.H)[0];
  }

  private stopsOf(id: BeatId): Cam[] {
    return this.stops[id] ?? [this.introCam(1)];
  }

  private step(t: number) {
    return this.state.reduced ? (t < 0.5 ? 0 : 1) : t;
  }

  private camAt(at: Located): Cam {
    const { span, phase, t } = at;
    const id = span.id;
    if (id === "intro") return this.introCam(this.state.reduced ? 1 : t);
    const stops = this.stopsOf(id);
    if (phase === "hold") {
      if (this.state.reduced) return stops[Math.min(stops.length - 1, Math.floor(t * stops.length))];
      return panAt(stops, t, easeInOut);
    }

    const prevStops = this.stopsOf(this.neighbor(id, -1));
    const from = prevStops[prevStops.length - 1];
    const to = stops[0];
    const u = this.step(t);
    if (id === "book") {
      const kid = this.kidCam(GUIDE_STOP_X);
      return u < 0.42 ? mixCam(from, kid, easeInOut(segment(u, 0, 0.42))) : mixCam(kid, to, easeInOut(segment(u, 0.42, 1)), 0.3);
    }
    if (id === "path") {
      const kid = this.kidCam(GUIDE_STOP_X);
      return u < 0.32 ? mixCam(from, kid, easeInOut(segment(u, 0, 0.32)), 0.3) : mixCam(kid, to, easeInOut(segment(u, 0.32, 1)));
    }
    if (id === "contact") {
      const mail = this.mailCam();
      return u < 0.62 ? mixCam(from, mail, easeInOut(segment(u, 0, 0.32))) : mixCam(mail, to, easeInOut(segment(u, 0.62, 0.84)), 0.3);
    }
    if (id === "end") return mixCam(from, to, easeInOut(u), 0.2);
    return mixCam(from, to, easeInOut(u));
  }

  private envCam(i: number): Cam {
    const box = this.boxOf(`env${i}`) ?? { x: -200, y: -620, w: 44, h: 30 };
    const s = Math.min((this.W * 0.62) / box.w, (this.H * 0.5) / box.h);
    return {
      rect: { cx: box.x + box.w / 2, cy: box.y + box.h * 0.62, w: this.W / s, h: this.H / s },
      area: { x: 0, y: 0, w: this.W, h: this.H },
    };
  }

  /* Kemajuan sebuah beat: 0 sebelum, 1 sesudah, t saat sedang bergerak. */
  private moveT(at: Located, id: BeatId) {
    const target = BEAT_INDEX[id];
    if (at.span.index < target) return 0;
    if (at.span.index > target || at.phase === "hold") return 1;
    return this.step(at.t);
  }

  /*
    Seberapa besar sebuah papan terlihat, 0..1. Penanda jalan dan buku ikut
    dari awal. Benda lain baru muncul saat kamera menuju ke adegannya.
  */
  private showOf(id: string, at: Located) {
    if (id === "path" || id === "book" || id === "contact") return 1;
    const beat = this.beatOfBoard(id);
    if (id === "end") return easeOutBack(segment(this.moveT(at, "end"), 0.45, 0.95));
    if (PASSING.has(id) || id.startsWith("fruit")) {
      const next = this.moveT(at, this.neighbor(beat, 1));
      return easeOutBack(segment(this.moveT(at, beat), 0.62, 0.98)) * (1 - easeInOut(segment(next, 0, 0.24)));
    }
    if (id.startsWith("photo")) {
      const delay = 0.3 + (Number(id.slice(5)) - 1) * 0.07;
      return easeOutBack(segment(this.moveT(at, this.firstPhoto()), delay, delay + 0.3));
    }
    /* Catatan di batang sudah terlihat dari adegan menulis, supaya catatan baru tampak ditempel. */
    if (id === "wall") return easeOutBack(segment(this.moveT(at, "guest"), 0.3, 0.6));
    const delay = id.startsWith("env") ? 0.3 + Number(id.slice(3)) * 0.08 : 0.3;
    return easeOutBack(segment(this.moveT(at, beat), delay, delay + 0.32));
  }

  private introP(at: Located) {
    if (this.state.reduced) return 1;
    return at.span.id === "intro" ? at.t : 1;
  }

  /* Frame */

  private frame(nowMs: number) {
    const now = nowMs / 1000;
    const dt = this.lastNow ? Math.min(0.05, now - this.lastNow) : 0;
    this.lastNow = now;
    const state = this.state;
    const plan = this.plan;
    if (!plan) return;

    const filled = `${state.noteCount > 0}|${state.photoMask}`;
    if (filled !== this.filled) {
      this.filled = filled;
      this.queueRebuild();
    }

    const target = Math.min(window.scrollY, plan.total);
    if (this.sy < 0 || state.reduced) {
      this.sy = target;
    } else if (Math.abs(target - this.sy) > this.H * 1.6) {
      if (this.lastCam) this.flight = { from: this.lastCam, t0: now, dur: 1.15 };
      this.sy = target;
    } else if (Math.abs(target - this.sy) < 0.4) {
      this.sy = target;
    } else {
      this.sy += (target - this.sy) * (1 - Math.exp(-dt / 0.085));
    }

    const at = locate(plan, this.sy);
    const atMusic = at.span.id === "music" && (at.phase === "hold" || at.t > 0.7);
    if (atMusic) this.musicSeen = true;
    if (at.span.id !== this.beat) {
      this.beat = at.span.id;
      this.hooks.onBeat(at.span.id);
    }
    const p = this.introP(at);
    const windVisible = !state.reduced && p >= 0.06;
    if (windVisible !== this.windShown) {
      this.windShown = windVisible;
      this.hooks.onWind(windVisible);
    }
    const moving = windVisible && !state.paused && !document.hidden;
    if (moving) this.sim += dt;
    this.pending += dt;

    /* Animasi dari klik dan ketikan berjalan dengan jam nyata, juga saat angin dihentikan. */
    const busy = this.busy(nowMs, dt);
    const signature = `${this.sy.toFixed(1)}|${this.canvas.width}|${this.canvas.height}|${state.version}|${this.planVersion}`;
    const changed = signature !== this.lastSignature;
    if (!moving && !changed && !busy) return;
    if (!changed && !busy && nowMs - this.lastDraw < 30) return;
    this.lastSignature = signature;
    this.lastDraw = nowMs;
    const step = Math.min(0.1, this.pending);
    this.pending = 0;

    let cam = this.camAt(at);
    if (this.certZoom > 0 && this.certFocus >= 0) {
      cam = mixCam(cam, this.envCam(this.certFocus), easeInOut(this.certZoom), 0.25);
    }
    if (this.flight) {
      const k = (now - this.flight.t0) / this.flight.dur;
      if (k >= 1 || state.reduced) this.flight = null;
      else cam = mixCam(this.flight.from, cam, easeInOut(k));
    }
    this.trackMotion(cam, now);
    this.lastCam = cam;

    this.draw(cam, at, step, moving, nowMs);
    this.placeBoards();
  }

  private busy(nowMs: number, dt: number) {
    const s = this.state;
    let busy = !!this.flight || Math.abs(window.scrollY - this.sy) > 0.4 || nowMs < this.pokedUntil;
    const age = (at: number) => nowMs - at;

    const wantCert = s.certIndex >= 0 ? 1 : 0;
    if (s.certIndex >= 0) this.certFocus = s.certIndex;
    if (s.reduced) this.certZoom = wantCert;
    else if (this.certZoom !== wantCert) {
      this.certZoom = clamp01(this.certZoom + Math.sign(wantCert - this.certZoom) * (dt / 0.6));
      busy = true;
    }
    if (this.certZoom === 0 && wantCert === 0) this.certFocus = -1;
    const wantFlap = s.certOpen ? 1 : 0;
    if (s.reduced) this.flap = wantFlap;
    else if (this.flap !== wantFlap) {
      this.flap = clamp01(this.flap + Math.sign(wantFlap - this.flap) * (dt / 0.7));
      busy = true;
    }

    const wantHead = s.playing && this.musicSeen ? 1 : 0;
    const wantRest = this.beat === "music" ? 1 : 0;
    if (s.reduced) this.swingRest = wantRest;
    else if (this.swingRest !== wantRest) {
      this.swingRest = clamp01(this.swingRest + Math.sign(wantRest - this.swingRest) * (dt / 0.9));
      busy = true;
    }
    if (s.reduced) this.headset = wantHead;
    else if (this.headset !== wantHead) {
      this.headset = clamp01(this.headset + Math.sign(wantHead - this.headset) * (dt / 1.4));
      busy = true;
    }

    if (age(s.pickAt) < 4200) busy = true;
    if (age(s.stickAt) < 2800) busy = true;
    if (age(s.typingAt) < 800) busy = true;
    if (s.bird === "thinking" || age(s.birdAt) < 1000) busy = true;
    return busy;
  }

  /* Menggambar */

  private draw(cam: Cam, at: Located, dt: number, moving: boolean, nowMs: number) {
    const { ctx, dpr, state } = this;
    const { s, tx, ty } = fit(cam);
    const camMat: Mat = [s * dpr, 0, 0, s * dpr, tx * dpr, ty * dpr];
    const lw = Math.pow(s, -0.35);
    const frame = moving ? Math.floor(this.sim / 0.17) % 3 : 0;
    const t = this.sim;
    const wind = windAt(t);
    const p = this.introP(at);
    const strength = state.reduced ? 0 : segment(p, 0.06, 0.4);

    this.stamp++;
    this.shot = { cam, at, frame, lw, t, moving, gust: wind.gust };
    resetHatchBudget();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = 1;

    const set = (m: Mat) => {
      const f = mul(camMat, m);
      ctx.setTransform(f[0], f[1], f[2], f[3], f[4], f[5]);
    };
    const world = () => ctx.setTransform(camMat[0], camMat[1], camMat[2], camMat[3], camMat[4], camMat[5]);

    const { g, S } = growth(p, state.reduced);
    const residents = state.reduced ? 1 : segment(p, 0.56, 0.76);
    const thin = lerp(0.3, 1, easeOut(segment(g, 0, 0.7)));

    /* Garis tanah dan rumput. Tanah dibiarkan putih. */
    world();
    drawSketch(ctx, this.groundLine, frame, lw);
    ctx.strokeStyle = INK.grass;
    ctx.lineWidth = 2.2 * lw;
    ctx.stroke(this.grass[frame]);

    /* Anak-anak lewat di belakang tiang dan pohon, supaya tidak menutupi papan yang sedang dibaca. */
    this.drawWalkers(world, set, p, frame, lw, t, moving, wind.sway);
    this.drawSignpost(set, world, frame, lw, t, moving);
    this.drawMailbox(set, world, at, frame, lw);

    /* Rangka pohon */
    const base: Mat = sc(S);
    const swayOf = (limb: Limb) => strength * limb.flex * 0.05 * windAt(t - limb.depth * 0.18 - limb.phase * 0.4).sway;
    poseLimbs(this.model.limbs, base, g, swayOf, this.mats, this.eff);
    const bloomOf = (i: number) => {
      const c = this.model.clumps[i];
      return easeOutBack(segment(g, c.bloom[0], c.bloom[1]));
    };

    this.drawClumps(set, 0, bloomOf, S, frame, lw, t, strength);
    for (const limb of this.model.limbs) {
      if (this.eff[limb.index] < 0.015) continue;
      set(mul(this.mats[limb.index], sc(thin, 1)));
      drawSketch(ctx, limb.sketch, frame, lw / Math.max(0.2, S));
    }
    this.drawClumps(set, 1, bloomOf, S, frame, lw, t, strength);
    this.drawApples(set, bloomOf, S, g, frame, lw);

    /* Benda yang menggantung di pohon */
    this.drawHanging(set, world, at, frame, lw, t, strength, wind.sway, residents, nowMs);
    ctx.globalAlpha = 1;

    /* Ayunan, anak di dahan, burung */
    if (residents > 0) {
      ctx.globalAlpha = easeOut(segment(residents, 0.2, 0.8));
      this.drawSwing(set, world, frame, lw, t, dt, moving, wind.sway);
      this.drawBranchKid(world, frame, lw, t, moving);
      this.drawBird(set, world, frame, lw, t, moving, nowMs);
      ctx.globalAlpha = 1;
    }

    this.drawGroundKids(set, world, frame, lw, t, moving, nowMs);
    this.drawGuide(world, at, p, frame, lw, t, moving);
    this.drawLeaves(set, dt, moving, g, S, wind.sway, frame, bloomOf);
    this.drawGusts(dt, moving, wind.gust, g > 0.7, ty);
    this.inkBoard("end");
    this.finish(cam);
  }

  private finish(cam: Cam) {
    const { ctx } = this;
    if (!this.grain) return;
    const { tx, ty } = fit(cam);
    const size = GRAIN_SIZE;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    this.grain.setTransform(new DOMMatrix().translate(((tx * this.dpr) % size) - size, ((ty * this.dpr) % size) - size));
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = this.grain;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = "destination-over";
    for (const rec of this.boards.values()) {
      if (rec.stamp !== this.stamp || !rec.visible) continue;
      for (const item of rec.inks) {
        if (item.kind !== "picture") continue;
        this.toBoard(rec);
        mendPicture(ctx, item, this.envOf(rec));
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  private dot(x: number, y: number, r: number, lw: number) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = INK.pencil;
    ctx.lineWidth = 1.6 * lw;
    ctx.stroke();
  }

  /* Jejak gelembung pikiran: tiga lingkaran kecil dari kepala ke awan, muncul bergantian sebelum awannya. */
  private thoughtTrail(world: () => void, from: P, to: P | null, lw: number, show: number, size = 1) {
    if (!to || show <= 0.01) return;
    world();
    const sizes = [2.2, 3.4, 4.8];
    sizes.forEach((r, i) => {
      const grown = clamp01(show * 1.6 - i * 0.2);
      if (grown <= 0) return;
      const u = 0.22 + i * 0.26;
      const bob = this.shot?.moving ? Math.sin(this.sim * 2 + i * 1.4) * 0.7 : 0;
      this.dot(lerp(from.x, to.x, u), lerp(from.y, to.y, u) + bob, r * size * grown, lw);
    });
  }

  /* Daun dan apel */

  private drawClumps(
    set: (m: Mat) => void,
    layer: 0 | 1,
    bloomOf: (i: number) => number,
    S: number,
    frame: number,
    lw: number,
    t: number,
    strength: number
  ) {
    this.model.clumps.forEach((clump, i) => {
      if (clump.layer !== layer) return;
      const bloom = bloomOf(i);
      if (bloom <= 0.01) return;
      const c = clumpCenter(this.model, this.mats, clump, S);
      const bob = Math.sin(t * 1.3 + clump.phase * 6) * 1.6 * strength;
      set(mul(tr(c.x + bob, c.y), sc(S * bloom)));
      drawSketch(this.ctx, clump.sketch, frame, lw / Math.max(0.2, S * bloom));
    });
  }

  private drawApples(set: (m: Mat) => void, bloomOf: (i: number) => number, S: number, g: number, frame: number, lw: number) {
    const ripe = easeOutBack(segment(g, 0.84, 1));
    if (ripe <= 0) return;
    this.model.apples.forEach((apple) => {
      if (apple.project >= 0 || apple.clump < 0) return;
      const clump = this.model.clumps[apple.clump];
      const c = clumpCenter(this.model, this.mats, clump, S);
      const b = bloomOf(apple.clump);
      set(mul(tr(c.x + apple.dx * S * b, c.y + apple.dy * S * b), sc(S * ripe)));
      drawSketch(this.ctx, apple.sketch, frame, lw / Math.max(0.2, S));
    });
  }

  private drawLeaves(
    set: (m: Mat) => void,
    dt: number,
    moving: boolean,
    g: number,
    S: number,
    sway: number,
    frame: number,
    bloomOf: (i: number) => number
  ) {
    const { ctx } = this;
    const t = this.sim;
    if (g > 0.9) {
      for (const leaf of this.groundLeaves) {
        if (leaf.landed > -9000 && t - leaf.landed > 40) continue;
        const age = leaf.landed > -9000 ? t - leaf.landed : 0;
        ctx.globalAlpha = age > 34 ? 1 - (age - 34) / 6 : 1;
        set(mul(tr(leaf.x, leaf.y), mul(rot(leaf.rot + Math.PI / 2), sc(leaf.size))));
        drawSketch(ctx, FALL_LEAVES[leaf.kind], frame, 1);
      }
      ctx.globalAlpha = 1;
    }

    if (moving && g > 0.62) {
      this.leafClock += dt * 0.9 * segment(g, 0.62, 0.9);
      while (this.leafClock >= 1 && this.leaves.length < 40) {
        this.leafClock -= 1;
        const pick = Math.floor(Math.random() * this.model.clumps.length);
        const clump = this.model.clumps[pick];
        if (bloomOf(pick) < 0.6) continue;
        const c = clumpCenter(this.model, this.mats, clump, S);
        const a = Math.random() * Math.PI * 2;
        const d = clump.r * S * Math.random() * 0.75;
        this.leaves.push({
          x: c.x + Math.cos(a) * d,
          y: c.y + Math.sin(a) * d * 0.8,
          rot: Math.random() * 6.28,
          spin: (Math.random() - 0.5) * 3,
          kind: Math.floor(Math.random() * 4),
          size: 0.9 + Math.random() * 0.5,
          landed: -1,
          phase: Math.random() * 6.28,
        });
      }
      if (this.leafClock > 1) this.leafClock = 0;
    }

    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const leaf = this.leaves[i];
      if (moving) {
        const vy = 36 + 10 * Math.sin(t * 2 + leaf.phase);
        const vx = 18 * sway + 18 * Math.sin(t * 1.3 + leaf.phase);
        leaf.x += vx * dt;
        leaf.y += vy * dt;
        leaf.rot += (leaf.spin + Math.sin(t * 2.4 + leaf.phase)) * dt;
      }
      if (leaf.y >= -1.5) {
        leaf.y = -1 - Math.random() * 2;
        leaf.landed = t;
        this.leaves.splice(i, 1);
        this.groundLeaves.push(leaf);
        if (this.groundLeaves.length > 60) this.groundLeaves.shift();
        continue;
      }
      set(mul(tr(leaf.x, leaf.y), mul(rot(leaf.rot), sc(leaf.size))));
      drawSketch(ctx, FALL_LEAVES[leaf.kind], frame, 1);
    }
  }

  /* Penanda jalan */

  private drawSignpost(set: (m: Mat) => void, world: () => void, frame: number, lw: number, t: number, moving: boolean) {
    const { ctx } = this;
    set(tr(POST_X, 0));
    drawSketch(ctx, this.post, frame, lw);

    /* Burung kecil di puncak tiang */
    const hop = moving ? Math.max(0, Math.sin(t * 1.1)) ** 12 * 5 : 0;
    set(mul(tr(POST_X + 2, -372 - hop), mul(rot(moving ? Math.sin(t * 0.8) * 0.12 : 0), sc(-0.62, 0.62))));
    drawSketch(ctx, this.bird, frame, lw / 0.62);
    ctx.fillStyle = INK.pencil;
    ctx.beginPath();
    ctx.arc(7, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK.yellow;
    ctx.beginPath();
    ctx.moveTo(14, -3);
    ctx.lineTo(21, 0);
    ctx.lineTo(14, 3);
    ctx.closePath();
    ctx.fill();

    /* Siput merayap pelan di tiang */
    const climb = (moving ? t * 0.9 : 0) % 70;
    set(mul(tr(POST_X - 9, -40 - climb), rot(-Math.PI / 2)));
    drawSketch(ctx, this.snail, frame, lw);

    /* Bunga di kaki tiang */
    [-30, -16, 22, 36].forEach((dx, i) => {
      set(mul(tr(POST_X + dx, 0), rot(moving ? Math.sin(t * 1.6 + i) * 0.08 : 0)));
      drawSketch(ctx, this.flowers[i], frame, lw);
    });
    this.inkBoard("path");
    world();
  }


  /*
    Urutan kontak mengikuti gulir: anak datang, membuka pintu kotak, menarik
    amplop, memegangnya di depan dada, lalu amplop terbuka dan surat keluar.
  */
  private mailPose(at: Located) {
    const q = this.moveT(at, "contact");
    const walk = segment(q, 0.12, 0.31);
    const door = easeInOut(segment(q, 0.36, 0.45));
    const reach = easeInOut(segment(q, 0.45, 0.51));
    const pull = easeInOut(segment(q, 0.52, 0.64));
    return {
      q,
      walk,
      x: lerp(MAIL_KID_X - 110, MAIL_KID_X, easeInOut(walk)),
      touch: easeInOut(segment(q, 0.31, 0.36)),
      door,
      reach,
      pull,
      open: segment(q, 0.78, 0.86),
      rise: easeOut(segment(q, 0.84, 0.97)),
      late: segment(q, 0.93, 1),
    };
  }

  private drawMailbox(set: (m: Mat) => void, world: () => void, at: Located, frame: number, lw: number) {
    const { ctx } = this;
    const { postH, h, left, right, depth } = MAILBOX;
    const pose = this.mailPose(at);
    const mouth = { x: MAILBOX_X + (left + right) / 2, y: -postH - h * 0.42 };

    set(tr(MAILBOX_X, 0));
    drawSketch(ctx, this.mailbox.post, frame, lw);
    drawSketch(ctx, this.mailbox.barrel, frame, lw);

    /* Bendera berdiri selama masih ada surat di dalam kotak. */
    const up = 1 - pose.pull;
    const angle = lerp(0.25, -Math.PI / 2, up);
    const pivot = { x: MAILBOX_X + right + depth * 0.42, y: -postH - h * 0.45 };
    const tip = { x: pivot.x + Math.cos(angle) * 22, y: pivot.y + Math.sin(angle) * 22 };
    world();
    ctx.strokeStyle = INK.pencil;
    ctx.lineWidth = 2.4 * lw;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    set(mul(tr(tip.x, tip.y), rot(angle + Math.PI / 2)));
    ctx.fillStyle = INK.red;
    ctx.lineWidth = 1.6 * lw;
    ctx.beginPath();
    ctx.rect(0, -1, 11, 8);
    ctx.fill();
    ctx.stroke();

    this.inkBoard("coding");

    /* Isi kotak, lalu amplopnya, lalu pintu yang rebah ke depan */
    set(tr(MAILBOX_X, 0));
    if (pose.door > 0) drawSketch(ctx, this.mailbox.hole, frame, lw);
    const held = { x: pose.x, y: MAIL_HELD_Y };
    const k = pose.pull;
    this.live.mail = {
      x: lerp(mouth.x, held.x, k),
      y: lerp(mouth.y + 3, held.y, k) - Math.sin(Math.PI * k) * 7,
      rot: lerp(0.12, 0, k),
      scale: lerp(0.94, 1, k),
      open: pose.open,
      rise: pose.rise,
      late: pose.late,
      shown: pose.door > 0.02,
    };
    if (pose.pull < 0.5) this.inkBoard("contact");
    /* Pintu rebah hampir datar supaya tidak menutupi kertas di tiangnya. */
    const fall = lerp(1, DOOR_OPEN, pose.door);
    if (Math.abs(fall) > 0.02) {
      set(mul(tr(MAILBOX_X, -postH), sc(1, fall)));
      drawSketch(ctx, this.mailbox.door, frame, lw);
    }
    world();
  }

  private drawHanging(
    set: (m: Mat) => void,
    world: () => void,
    at: Located,
    frame: number,
    lw: number,
    t: number,
    strength: number,
    sway: number,
    residents: number,
    nowMs: number
  ) {
    const { ctx, state } = this;
    const limbs = this.model.limbs;
    const id = this.model.byId;
    const string = (from: P, to: P, k: number) => {
      if (k < 0.02) return;
      const u = Math.min(1, k);
      world();
      ctx.strokeStyle = INK.pencil;
      ctx.lineWidth = 1.4 * lw;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(lerp(from.x, to.x, u), lerp(from.y, to.y, u));
      ctx.stroke();
    };

    const paper = limbPoint(limbs, this.mats, id.trunk, -PAPER_TOP / 460);
    this.live.paper = { x: paper.x, y: paper.y, rot: paper.h * 0.9 - 0.015 };
    this.inkBoard("repos");
    if (state.noteCount) this.inkBoard("wall");

    /* Tali jemuran ditarik dari dahan kiri ke kanan sebelum fotonya dijepit. */
    const { a, b, c } = this.clothesline(this.mats);
    const lineIn = easeOut(segment(this.moveT(at, this.firstPhoto()), 0.1, 0.4));
    this.live.photos = PHOTO_US.map((u, i) => {
      const pt = quad(a, c, b, u);
      const swing = quadSlope(a, c, b, u) * 0.4 + strength * 0.05 * Math.sin(t * 1.7 + i * 1.3);
      return { x: pt.x, y: pt.y - 3, rot: swing };
    });
    if (lineIn > 0) {
      world();
      ctx.strokeStyle = INK.pencil;
      ctx.lineWidth = 1.5 * lw;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const end = quad(a, c, b, lineIn);
      ctx.quadraticCurveTo(lerp(a.x, c.x, lineIn), lerp(a.y, c.y, lineIn), end.x, end.y);
      ctx.stroke();
      PHOTO_US.forEach((_, i) => this.inkBoard(`photo${i + 1}`));
    }

    this.live.env = ENVELOPE_TS.map((u, i) => {
      const top = limbPoint(limbs, this.mats, id.signs, u);
      const still = this.certFocus === i ? this.certZoom : 0;
      const swing = (strength * 0.08 * Math.sin(t * 1.5 + i * 1.7) + sway * 0.03 * strength) * (1 - still);
      const len = ENVELOPE_STRINGS[i];
      const end = { x: top.x - Math.sin(swing) * len, y: top.y + Math.cos(swing) * len };
      string(top, end, this.showOf(`env${i}`, at));
      return { x: end.x, y: end.y, rot: swing };
    });
    {
      const top = limbPoint(limbs, this.mats, id.signs, 0.03);
      const swing = strength * 0.06 * Math.sin(t * 1.3 + 0.4);
      const end = { x: top.x - Math.sin(swing) * 24, y: top.y + Math.cos(swing) * 24 };
      const show = this.showOf("certs", at);
      string({ x: top.x - 8, y: top.y }, { x: end.x - 14, y: end.y }, show);
      string({ x: top.x + 8, y: top.y }, { x: end.x + 14, y: end.y }, show);
      this.live.certLabel = { x: end.x, y: end.y, rot: swing };
    }
    this.inkBoard("certs");
    ENVELOPE_TS.forEach((_, i) => {
      const letter = this.boards.get(`env${i}`)?.inks[0];
      if (letter) {
        letter.open = i === this.certFocus ? segment(this.flap, 0, 0.55) : 0;
        letter.rise = i === this.certFocus ? easeInOut(segment(this.flap, 0.45, 1)) : 0;
      }
      this.inkBoard(`env${i}`);
    });

    /* Papan kecil "dengarkan" digantung dari dahan ayunan */
    const listen = this.boards.get("listen");
    if (listen) {
      const spec = staticSpec("listen", this.narrow);
      const top = limbPoint(limbs, this.mats, id.swing, this.narrow ? 0.6 : 0.97);
      const show = this.showOf("listen", at);
      if (spec) {
        string({ x: top.x - 6, y: top.y }, { x: spec.x - spec.world * 0.34, y: spec.y + 2 }, show);
        string({ x: top.x + 6, y: top.y }, { x: spec.x + spec.world * 0.34, y: spec.y + 2 }, show);
      }
    }

    this.drawFruits(set, world, at, frame, lw, t, strength, sway, residents, nowMs);
    this.inkBoard("social");
    world();
  }

  /*
    Buah media sosial. Selama adegan lain ukurannya sama seperti buah biasa;
    saat kamera sampai, buahnya membesar dan ikonnya terlihat.
  */
  private drawFruits(
    set: (m: Mat) => void,
    world: () => void,
    at: Located,
    frame: number,
    lw: number,
    t: number,
    strength: number,
    sway: number,
    residents: number,
    nowMs: number
  ) {
    const { ctx, state } = this;
    const grown = state.reduced ? 1 : easeOutBack(segment(residents, 0.2, 0.9));
    if (grown <= 0.02) return;
    const ripe = this.showOf("social", at);
    const big = fruitWorld(this.narrow) / (FRUIT_R * 2);
    const pickAge = (nowMs - state.pickAt) / 1000;
    this.live.fruits = fruitSpots(this.narrow).map((spot, i) => {
      const top = limbPoint(this.model.limbs, this.mats, this.model.byId[spot.limb], spot.t);
      const rec = this.boards.get(`fruit${i}`);
      const hot = ripe > 0.5 && rec?.el.matches(":hover, :focus-within") ? 1 : 0;
      const sw = strength * lerp(0.1, 0.05, ripe) * Math.sin(t * 1.8 + i * 1.1) + sway * 0.03 * strength;
      const hang = lerp(20, spot.hang, ripe);
      const home = { x: top.x - Math.sin(sw) * hang, y: top.y + Math.cos(sw) * hang };
      let { x, y } = home;
      let r = sw + (hot && !state.reduced ? Math.sin(nowMs / 90) * 0.06 : 0);
      let k = lerp(0.72, big * (1 + hot * 0.06), ripe) * grown;
      let stem = true;
      if (i === state.pickIndex && pickAge >= 0 && pickAge < 4.2 && !state.reduced) {
        if (pickAge < 0.34) {
          r += Math.sin(pickAge * 42) * 0.32 * (1 - pickAge / 0.4);
        } else if (pickAge < 0.5) {
          const q = segment(pickAge, 0.34, 0.5);
          y -= Math.sin(q * Math.PI) * 8;
          k *= 1 + 0.12 * Math.sin(q * Math.PI);
        } else if (pickAge < 3.3) {
          stem = false;
          const fall = pickAge - 0.5;
          const groundY = -FRUIT_R * k;
          const dropY = y + 0.5 * 1500 * fall * fall;
          if (dropY < groundY) {
            y = dropY;
            r += fall * 5;
          } else {
            const tHit = Math.sqrt((2 * (groundY - y)) / 1500);
            const after = fall - tHit;
            y = groundY - Math.abs(Math.sin(after * 9)) * 14 * Math.exp(-after * 5);
            r += tHit * 5 + Math.min(after, 0.6) * 3;
            x += Math.min(after, 0.6) * 30;
          }
        } else {
          /* Buah baru tumbuh lagi di tangkai yang sama */
          k *= easeOutBack(segment(pickAge, 3.3, 3.9));
        }
      }
      if (k > 0.02) {
        if (stem) {
          world();
          ctx.strokeStyle = INK.barkDark;
          ctx.lineWidth = lerp(2, 3, ripe) * lw;
          ctx.beginPath();
          ctx.moveTo(top.x, top.y);
          ctx.lineTo(x, y - FRUIT_R * k);
          ctx.stroke();
        }
        set(mul(tr(x, y), mul(rot(r), sc(k))));
        drawSketch(ctx, this.fruits[i], frame, lw / Math.max(0.3, Math.sqrt(k)));
        if (ripe > 0.05) {
          ctx.globalAlpha = clamp01(ripe);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(0, 0, 12.4, 11.8, 0.3 + frame, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(-8.6, -8.6);
          ctx.scale(0.172, 0.172);
          drawDoodle(ctx, SOCIAL_ICONS[i], frame, 1);
          ctx.globalAlpha = 1;
        }
      }
      return { ...home, rot: 0, k };
    });
    if (ripe > 0.02) this.live.fruits.forEach((_, i) => this.inkBoard(`fruit${i}`));
  }

  private drawSwing(
    set: (m: Mat) => void,
    world: () => void,
    frame: number,
    lw: number,
    t: number,
    dt: number,
    moving: boolean,
    sway: number
  ) {
    const { ctx } = this;
    const base = ctx.globalAlpha;
    const limbs = this.model.limbs;
    const id = this.model.byId;
    const r1 = limbPoint(limbs, this.mats, id.swing, 0.5);
    const r2 = limbPoint(limbs, this.mats, id.swing, 0.62);
    const pivot = { x: (r1.x + r2.x) / 2, y: (r1.y + r2.y) / 2 };
    const ropeLen = 232;

    /* Saat memasang headset, tangan lepas dari tali dan ayunan melambat. */
    const h = this.headset;
    const handsUp = h > 0 && h < 1 ? easeInOut(Math.min(segment(h, 0, 0.22), 1 - segment(h, 0.78, 1))) : 0;
    const calm = 1 - 0.8 * (h > 0 && h < 1 ? Math.sin(Math.PI * h) : 0);
    /* Saat kamera di ayunan, ayunan pelan supaya anak tetap di dalam bingkai. */
    const amp = 0.32 * (1 - 0.72 * easeInOut(this.swingRest));
    const theta = (moving ? amp * Math.sin(t * 2.1) + 0.04 * sway : 0.1) * calm;
    const seat = { x: pivot.x - Math.sin(theta) * ropeLen, y: pivot.y + Math.cos(theta) * ropeLen };
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const seatL = { x: seat.x - 20 * cos, y: seat.y - 20 * sin };
    const seatR = { x: seat.x + 20 * cos, y: seat.y + 20 * sin };
    world();
    ctx.strokeStyle = INK.rope;
    ctx.lineWidth = 2.6 * lw;
    ctx.beginPath();
    ctx.moveTo(r1.x, r1.y);
    ctx.lineTo(seatL.x, seatL.y);
    ctx.moveTo(r2.x, r2.y);
    ctx.lineTo(seatR.x, seatR.y);
    ctx.stroke();
    set(mul(tr(seat.x, seat.y), rot(theta)));
    drawSketch(ctx, this.seat, frame, lw);

    const kidFig = this.fig.swingKid;
    const u = kidFig.unit;
    const r = kidFig.p.headR;
    const headLocal = { x: 0, y: -(kidFig.p.headY - kidFig.p.hip) };
    const anchor = { x: seat.x + Math.sin(theta) * 4, y: seat.y - Math.cos(theta) * 4 };
    const grip = (top: P, end: P): P => {
      const wx = lerp(top.x, end.x, 0.86) - anchor.x;
      const wy = lerp(top.y, end.y, 0.86) - anchor.y;
      return { x: (wx * cos + wy * sin) / u, y: (-wx * sin + wy * cos) / u };
    };
    const side = (s: number): P => ({ x: s * (r + 3), y: headLocal.y + 3 });
    const mix = (a: P, b: P, k: number): P => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
    const toWorld = (lx: number, ly: number): P => ({
      x: anchor.x + (lx * cos - ly * sin) * u,
      y: anchor.y + (lx * sin + ly * cos) * u,
    });

    world();
    const kid = drawFigure(
      ctx,
      kidFig,
      {
        x: anchor.x,
        y: anchor.y,
        dir: handsUp > 0.05 ? 0 : 1,
        mode: "sit",
        rotation: theta,
        legSwing: moving ? t * 2.1 + 0.6 : 0.4,
        handL: mix(grip(r1, seatL), side(-1), handsUp),
        handR: mix(grip(r2, seatR), side(1), handsUp),
        headset: h >= 1,
        blink: moving && t % 4.3 < 0.14,
        mouth: h >= 1 ? "smile" : undefined,
      },
      frame,
      lw
    );

    /* Headset: di pundak saat tidak ada lagu, naik ke kepala saat lagu diputar. */
    if (h < 1) {
      const lift = easeInOut(segment(h, 0.22, 0.78));
      const neck = toWorld(0, headLocal.y + r * 0.95);
      const head = toWorld(0, headLocal.y);
      const x = lerp(neck.x, head.x, lift);
      const y = lerp(neck.y, head.y, lift) - Math.sin(Math.PI * lift) * 8;
      const flip = lerp(-0.62, 1, lift);
      set(mul(tr(x, y), mul(rot(theta), sc(lerp(0.96, 1, lift) * u, flip * u))));
      drawHeadset(ctx, r, lw / u);
    }

    /* Not lagu hanya keluar saat lagu benar-benar sedang diputar */
    if (moving && h >= 1) {
      this.noteClock += dt;
      if (this.noteClock > 0.7) {
        this.noteClock = 0;
        this.notes.push({
          x: kid.head.x + 14,
          y: kid.head.y - 12,
          t0: t,
          double: Math.random() > 0.5,
          color: Math.random() > 0.5 ? INK.blue : INK.purple,
          drift: Math.random() * 6.28,
        });
      }
    }
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const note = this.notes[i];
      const age = t - note.t0;
      if (age > 3.2) {
        this.notes.splice(i, 1);
        continue;
      }
      if (moving) {
        note.y -= 26 * dt;
        note.x += (Math.sin(age * 2.2 + note.drift) * 14 + sway * 10) * dt;
      }
      ctx.globalAlpha = base * (1 - age / 3.2);
      set(mul(tr(note.x, note.y), mul(rot(Math.sin(age * 3 + note.drift) * 0.25), sc(0.9))));
      drawMusicNote(ctx, note.double, note.color, lw);
    }
    ctx.globalAlpha = base;

    if (this.shot) {
      const show = this.showOf("music", this.shot.at);
      this.thoughtTrail(world, { x: kid.head.x + 6, y: kid.head.y - 14 }, this.anchorOf("music", this.narrow ? 0.36 : 0.16, 0.96), lw, show);
      /* Setelah tali ayunan, supaya tali tidak melintasi tulisannya di layar sempit. */
      this.inkBoard("listen");
      this.inkBoard("music");
    }
  }

  private drawBranchKid(world: () => void, frame: number, lw: number, t: number, moving: boolean) {
    const seatPt = limbPoint(this.model.limbs, this.mats, this.model.byId.fruit, 0.2);
    const normal = { x: -Math.cos(seatPt.h), y: -Math.sin(seatPt.h) };
    world();
    drawFigure(
      this.ctx,
      this.fig.branchKid,
      {
        x: seatPt.x + normal.x * 11,
        y: seatPt.y + normal.y * 11,
        dir: 1,
        mode: "sit",
        legSwing: moving ? t * 2.6 : 0,
        armL: -0.3,
        armR: 0.9,
        blink: moving && t % 5.1 < 0.14,
      },
      frame,
      lw
    );
  }

  /* Burung peliharaan di sarang */

  private drawBird(set: (m: Mat) => void, world: () => void, frame: number, lw: number, t: number, moving: boolean, nowMs: number) {
    const { ctx, state } = this;
    const topClump = this.model.clumps.findIndex((c) => c.limb === "top4");
    const tc = clumpCenter(this.model, this.mats, this.model.clumps[topClump], 1);
    const nest = { x: tc.x + 12, y: tc.y - this.model.clumps[topClump].r * 0.86 };
    const now = nowMs / 1000;
    const answerAge = (nowMs - state.birdAt) / 1000;
    let tilt = moving ? Math.sin(t * 0.9) * 0.14 : 0;
    let hop = 0;
    if (!state.reduced && state.bird === "thinking") {
      tilt = -0.28 + Math.sin(now * 2.4) * 0.12;
    } else if (!state.reduced && state.bird === "answer" && answerAge < 0.9) {
      hop = Math.abs(Math.sin(answerAge * Math.PI * 3)) * 7 * (1 - answerAge / 0.9);
    }
    const body = { x: nest.x + 4, y: nest.y - 14 - hop };
    set(mul(tr(body.x, body.y), rot(tilt)));
    drawSketch(ctx, this.bird, frame, lw);
    ctx.fillStyle = INK.pencil;
    ctx.beginPath();
    ctx.arc(7, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK.orange;
    ctx.strokeStyle = INK.pencil;
    ctx.lineWidth = 1.2 * lw;
    ctx.beginPath();
    const open = state.bird === "answer" && answerAge < 0.9 ? Math.abs(Math.sin(answerAge * 14)) * 3 : 0;
    ctx.moveTo(14, -3);
    ctx.lineTo(22, -open * 0.5);
    ctx.lineTo(14, 3 + open);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    set(tr(nest.x, nest.y));
    drawSketch(ctx, this.nest, frame, lw);
    this.live.birdHead = { x: body.x + 8, y: body.y - 10 };

    if (this.shot) {
      const show = this.showOf("birdsay", this.shot.at);
      this.thoughtTrail(world, this.live.birdHead, this.anchorOf("birdsay", this.narrow ? 0.5 : 0.84, 0.94), lw, show, 0.8);
      this.inkBoard("birdsay");
      this.inkBoard("bird");
    }
  }

  /* Dua anak di bawah pohon (buku tamu) */

  private drawGroundKids(
    set: (m: Mat) => void,
    world: () => void,
    frame: number,
    lw: number,
    t: number,
    moving: boolean,
    nowMs: number
  ) {
    const { ctx, state } = this;
    const typing = !state.reduced && nowMs - state.typingAt < 800;
    const stickAge = (nowMs - state.stickAt) / 1000;
    const sticking = !state.reduced && stickAge >= 0 && stickAge < 2.6;
    const now = nowMs / 1000;

    const show = this.shot ? this.showOf("guest", this.shot.at) : 0;
    const signBox = this.boxOf("stick");

    /* Anak perempuan memegang papan tombol; bertepuk tangan saat catatan menempel */
    const clap = sticking && stickAge > 1.3 && stickAge < 2 ? Math.abs(Math.sin(stickAge * 18)) : 0;
    world();
    const girl = drawFigure(
      ctx,
      this.fig.girl,
      {
        x: GIRL_X,
        y: 0,
        dir: 1,
        mode: "stand",
        blink: moving && t % 3.7 < 0.14,
        handL: !clap && signBox && show > 0.02 ? this.holdSign(signBox, clamp01(show)) : undefined,
        armL: clap ? lerp(2.3, 2.75, clap) : -0.25,
        armR: clap ? -lerp(2.3, 2.75, clap) : 0.25,
        mouth: clap ? "o" : "smile",
      },
      frame,
      lw
    );

    /* Anak laki-laki: menulis saat pengunjung mengetik, lalu menempel catatan ke batang */
    const boyFig = this.fig.boy;
    const unit = boyFig.unit;
    const hipY = -boyFig.p.hip * unit;
    let x = BOY_X;
    let dir = 1;
    let mode: "stand" | "walk" = "stand";
    let handR: P | undefined;
    let handL: P | undefined;
    let carry = false;
    const slot = slotWorld(state.stickSlot);
    const standX = slot.x - 18;
    if (sticking) {
      carry = stickAge < 1.3;
      if (stickAge < 0.8) {
        x = lerp(BOY_X, standX, easeInOut(stickAge / 0.8));
        mode = "walk";
      } else if (stickAge < 1.6) {
        x = standX;
        const reach = easeOut(segment(stickAge, 0.8, 1.15)) * (1 - easeInOut(segment(stickAge, 1.35, 1.6)));
        const push = stickAge > 1.15 && stickAge < 1.3 ? Math.sin(segment(stickAge, 1.15, 1.3) * Math.PI) * 2 : 0;
        const chest = { x: 6, y: -14 };
        const target = { x: (slot.x - x) / unit + push, y: (slot.y - (hipY)) / unit };
        handR = { x: lerp(chest.x, target.x, reach), y: lerp(chest.y, target.y, reach) };
      } else {
        x = lerp(standX, BOY_X, easeInOut(segment(stickAge, 1.6, 2.5)));
        mode = stickAge < 2.5 ? "walk" : "stand";
        dir = stickAge < 2.5 ? -1 : 1;
      }
    } else if (typing) {
      handL = { x: -3, y: -12 };
      handR = { x: 4 + Math.sin(now * 26) * 2.4, y: -15 + Math.cos(now * 19) * 1.4 };
    }
    world();
    const boy = drawFigure(
      ctx,
      boyFig,
      {
        x,
        y: 0,
        dir: typing && !sticking ? 0 : dir,
        mode,
        phase: x * 0.14,
        handL,
        handR,
        armL: -0.3,
        armR: 0.3,
        blink: moving && t % 4.9 < 0.14,
        mouth: typing ? "o" : undefined,
      },
      frame,
      lw
    );

    if (typing && !sticking) {
      set(mul(tr(boy.handL.x + 4, boy.handL.y - 4), rot(-0.1)));
      drawSketch(ctx, this.paper, frame, lw);
      world();
      ctx.strokeStyle = INK.red;
      ctx.lineWidth = 3.4 * lw;
      ctx.beginPath();
      ctx.moveTo(boy.handR.x, boy.handR.y);
      ctx.lineTo(boy.handR.x + 3, boy.handR.y - 8);
      ctx.stroke();
    }
    if (carry) {
      const hand = boy.handR;
      set(mul(tr(hand.x + 2, hand.y - 6), rot(0.08)));
      drawSketch(ctx, this.paper, frame, lw);
    }

    this.inkBoard("stick");
    if (show > 0.5 && signBox && !clap) {
      world();
      drawGrip(ctx, girl.handL.x, girl.handL.y, 1, lw);
    }
    const between = { x: (girl.head.x + BOY_X) / 2, y: Math.min(girl.head.y, boy.head.y) - 14 };
    this.thoughtTrail(world, between, this.anchorOf("guest", 0.5, 0.96), lw, show);
    this.inkBoard("guest");
    world();
  }

  private holdSign(box: Box, k: number): P {
    const { p, unit } = this.fig.girl;
    const rest = { x: -p.shoulderW + Math.sin(-0.25) * p.arm, y: -(p.shoulder - p.hip) + 4 + Math.cos(0.25) * p.arm };
    const edge = { x: (box.x + box.w - 1 - GIRL_X) / unit, y: (box.y + box.h * 0.5) / unit + p.hip };
    return { x: lerp(rest.x, edge.x, k), y: lerp(rest.y, edge.y, k) };
  }

  /* Anak pembawa buku */

  private guidePose(at: Located, p: number) {
    const reduced = this.state.reduced;
    const bookT = this.moveT(at, "book");
    const pathT = this.moveT(at, "path");
    const walkIn = reduced ? 1 : segment(p, 0.66, 0.9);
    const walkOut = segment(pathT, 0.36, 0.9);
    let x = GUIDE_STOP_X;
    let mode: "stand" | "walk" = "stand";
    let dir = 0;
    if (walkIn < 1) {
      x = lerp(GUIDE_START_X, GUIDE_STOP_X, 1 - Math.pow(1 - walkIn, 1.6));
      mode = walkIn > 0 ? "walk" : "stand";
      dir = 1;
    } else if (walkOut > 0) {
      x = lerp(GUIDE_STOP_X, GUIDE_POST_X, easeInOut(walkOut));
      mode = walkOut < 1 ? "walk" : "stand";
      dir = -1;
    }
    const lift = easeInOut(segment(bookT, 0.04, 0.36));
    const lower = easeInOut(segment(pathT, 0.18, 0.34));
    const held = lift * (1 - lower);
    const cover = easeInOut(segment(bookT, 0.46, 0.92)) * (1 - easeInOut(segment(pathT, 0, 0.22)));
    const leaf = easeInOut(segment(this.moveT(at, "study"), 0.12, 0.88)) * (1 - easeInOut(segment(pathT, 0, 0.22)));
    const atPost = walkOut >= 1;
    const look = atPost ? 1 - easeInOut(segment(this.moveT(at, "repos"), 0, 0.3)) : 0;
    if (atPost) dir = -1;
    if (held > 0.5) dir = 0;
    return { x, mode, dir, held, cover, leaf, look, phase: (x - GUIDE_START_X) * 0.075, visible: walkIn > 0 };
  }

  /* Selama kamera di puncak pohon, anak pembawa buku pindah ke dekat kotak surat dan bukunya ditinggal di bawah penanda jalan. */
  private drawMailKid(world: () => void, at: Located, frame: number, lw: number, t: number, moving: boolean) {
    const { ctx } = this;
    const fig = this.fig.guide;
    const { unit, p } = fig;
    const pose = this.mailPose(at);
    const { postH, h, left } = MAILBOX;
    const local = (wx: number, wy: number): P => ({ x: (wx - pose.x) / unit, y: wy / unit + p.hip });
    const mix = (a: P, b: P, k: number): P => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
    const rest = (side: 1 | -1): P => ({ x: side * (6 + Math.sin(0.42) * p.arm), y: -22 + Math.cos(0.42) * p.arm });

    /* Tangan mengikuti pegangan pintu yang rebah, lalu masuk ke kotak, lalu memegang amplop. */
    const knob = local(MAILBOX_X + left + 5, -postH - h * 0.6 * lerp(1, DOOR_OPEN, pose.door));
    const inside = local(MAILBOX_X + left + 6, -postH - h * 0.4);
    const edge = MAIL_WORLD / 2 - 0.2;
    const mail = this.live.mail;
    const gripL = local(mail.x - edge, mail.y - 1);
    const gripR = local(mail.x + edge, mail.y - 1);
    let handR: P | undefined;
    let handL: P | undefined;
    if (pose.touch > 0) {
      handR = mix(rest(1), mix(knob, inside, pose.reach), pose.touch);
      if (pose.pull > 0) {
        handR = mix(inside, gripR, pose.pull);
        handL = mix(rest(-1), gripL, segment(pose.pull, 0.55, 1));
      }
    }
    const front = pose.pull > 0.7;
    world();
    const drawn = drawFigure(
      ctx,
      fig,
      {
        x: pose.x,
        y: 0,
        dir: front ? 0 : 1,
        mode: pose.walk > 0 && pose.walk < 1 ? "walk" : "stand",
        phase: pose.x * 0.12,
        look: front ? 0 : pose.touch * 0.4,
        handL,
        handR,
        armL: -0.42,
        armR: 0.42,
        blink: moving && t % 4.6 < 0.15,
        mouth: pose.door > 0.3 && pose.pull < 0.6 ? "o" : "smile",
      },
      frame,
      lw
    );
    if (pose.pull < 0.5) return;
    this.inkBoard("contact");
    world();
    drawGrip(ctx, drawn.handL.x, drawn.handL.y, -1, lw);
    drawGrip(ctx, drawn.handR.x, drawn.handR.y, 1, lw);
  }

  private drawGuide(
    world: () => void,
    at: Located,
    p: number,
    frame: number,
    lw: number,
    t: number,
    moving: boolean
  ) {
    if (this.moveT(at, "bird") >= 1) {
      this.live.book = { x: GUIDE_POST_X, y: -14, rot: -0.24, scale: 0.72, fx: 0.75, cover: 0, leaf: 0 };
      this.inkBook();
      this.drawMailKid(world, at, frame, lw, t, moving);
      return;
    }
    const g = this.guidePose(at, p);
    const fig = this.fig.guide;
    const unit = fig.unit;
    const hipY = -fig.p.hip * unit;

    /* Buku: dibawa di samping badan, lalu diangkat ke depan dada dan dibuka. */
    const sideDir = g.dir === 0 ? 1 : g.dir;
    const carry = { x: g.x + sideDir * 11, y: -40, rot: sideDir * 0.14, scale: 0.72 };
    const heldPos = { x: g.x, y: BOOK_HELD_Y, rot: 0, scale: 1 };
    const k = g.held;
    const arc = Math.sin(Math.PI * k) * 6;
    const book = {
      x: lerp(carry.x, heldPos.x, k),
      y: lerp(carry.y, heldPos.y, k) - arc,
      rot: lerp(carry.rot, 0, k),
      scale: lerp(carry.scale, 1, k),
      fx: lerp(0.75, 0.5, g.cover),
      cover: g.cover,
      leaf: g.leaf,
    };
    this.live.book = book;

    if (!g.visible) return;
    const half = lerp(PAGE_WORLD / 2, PAGE_WORLD, g.cover) * book.scale;
    const toLocal = (wx: number, wy: number): P => ({ x: (wx - g.x) / unit, y: (wy - hipY) / unit });
    let handL: P | undefined;
    let handR: P | undefined;
    if (k > 0.02) {
      const restL = { x: -6 + Math.sin(-0.42) * fig.p.arm, y: -22 + Math.cos(-0.42) * fig.p.arm };
      const restR = { x: 6 + Math.sin(0.42) * fig.p.arm, y: -22 + Math.cos(0.42) * fig.p.arm };
      const edgeL = toLocal(book.x - half - 0.6, book.y + 7);
      const edgeR = toLocal(book.x + half + 0.6, book.y + 7);
      handL = { x: lerp(restL.x, edgeL.x, k), y: lerp(restL.y, edgeL.y, k) };
      handR = { x: lerp(restR.x, edgeR.x, k), y: lerp(restR.y, edgeR.y, k) };
    } else {
      const grip = toLocal(carry.x, carry.y + 6);
      if (sideDir > 0) handR = grip;
      else handL = grip;
    }
    world();
    const drawn = drawFigure(
      this.ctx,
      fig,
      {
        x: g.x,
        y: 0,
        dir: g.dir,
        mode: g.mode,
        phase: g.phase,
        look: g.look,
        handL,
        handR,
        armL: -0.42,
        armR: 0.42,
        blink: moving && t % 4.6 < 0.15,
      },
      frame,
      lw
    );
    this.inkBook();
    world();
    if (k > 0.5) {
      drawGrip(this.ctx, drawn.handL.x, drawn.handL.y, -1, lw);
      drawGrip(this.ctx, drawn.handR.x, drawn.handR.y, 1, lw);
    } else {
      const hand = sideDir > 0 ? drawn.handR : drawn.handL;
      drawGrip(this.ctx, hand.x, hand.y, sideDir > 0 ? 1 : -1, lw);
    }
  }

  private drawWalkers(
    world: () => void,
    set: (m: Mat) => void,
    p: number,
    frame: number,
    lw: number,
    t: number,
    moving: boolean,
    sway: number
  ) {
    if (this.state.reduced) return;
    if (!this.kidsPlayed && p >= 0.36 && moving) {
      this.kidsPlayed = true;
      this.kidsStart = t;
    }
    if (this.kidsStart === null) return;
    const elapsed = t - this.kidsStart;
    const x0 = 1100 - 160 * elapsed;
    if (x0 < -1500) {
      this.kidsStart = null;
      return;
    }
    const { ctx } = this;
    world();
    const kiteKid = drawFigure(ctx, this.fig.kiteKid, { x: x0, y: 0, dir: -1, mode: "walk", phase: x0 * 0.12, armR: 2.4 }, frame, lw);
    drawFigure(ctx, this.fig.walkGirl, { x: x0 + 70, y: 0, dir: -1, mode: "walk", phase: x0 * 0.11 + 1.2, armR: 0.95 }, frame, lw);
    drawFigure(ctx, this.fig.walkBoy, { x: x0 + 104, y: 0, dir: -1, mode: "walk", phase: x0 * 0.13 + 2.1, armL: -0.95 }, frame, lw);

    const hand = kiteKid.handR;
    const kite = { x: hand.x + 150 + Math.sin(t * 1.3) * 12 + sway * 18, y: hand.y - 210 + Math.sin(t * 2.1) * 10 };
    world();
    ctx.strokeStyle = INK.pencilSoft;
    ctx.lineWidth = 1.3 * lw;
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y);
    ctx.quadraticCurveTo(hand.x + 110, hand.y - 40, kite.x, kite.y + 26);
    ctx.stroke();
    ctx.strokeStyle = INK.pencil;
    ctx.beginPath();
    ctx.moveTo(kite.x, kite.y + 28);
    for (let i = 1; i <= 6; i++) ctx.lineTo(kite.x + i * 11, kite.y + 30 + i * 9 + Math.sin(t * 4 + i) * 5);
    ctx.stroke();
    for (let i = 2; i <= 6; i += 2) {
      const bx = kite.x + i * 11;
      const by = kite.y + 30 + i * 9 + Math.sin(t * 4 + i) * 5;
      ctx.fillStyle = i === 4 ? INK.yellow : INK.red;
      ctx.beginPath();
      ctx.moveTo(bx - 5, by - 4);
      ctx.lineTo(bx + 5, by + 4);
      ctx.lineTo(bx + 5, by - 4);
      ctx.lineTo(bx - 5, by + 4);
      ctx.closePath();
      ctx.fill();
    }
    set(mul(tr(kite.x, kite.y), rot(Math.sin(t * 1.7) * 0.15 + 0.2)));
    drawSketch(ctx, this.kite, frame, lw);
  }

  /* Garis angin (ruang layar) */

  private drawGusts(dt: number, moving: boolean, gust: number, allowed: boolean, groundY: number) {
    const { ctx, dpr } = this;
    const t = this.sim;
    const sky = Math.min(this.H * 0.55, groundY - 40);
    if (moving && allowed && sky > this.H * 0.12) {
      this.gustCooldown -= dt;
      if (gust > 0.35 && this.gustCooldown <= 0 && this.gusts.length < 3) {
        this.gustCooldown = 2.4 + Math.random() * 1.6;
        this.gusts.push({
          x: this.W * (0.04 + Math.random() * 0.4),
          y: this.H * 0.08 + Math.random() * (sky - this.H * 0.08),
          len: Math.min(this.W * 0.32, 360),
          t0: t,
          dir: Math.random() > 0.5 ? 1 : -1,
        });
      }
    }
    if (!this.gusts.length) return;
    /* Angin lewat di belakang semua benda, supaya tidak mencoret awan dan kertas. */
    ctx.globalCompositeOperation = "destination-over";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = INK.pencilSoft;
    ctx.lineWidth = 2;
    for (let i = this.gusts.length - 1; i >= 0; i--) {
      const gst = this.gusts[i];
      const age = t - gst.t0;
      if (age > 2.4) {
        this.gusts.splice(i, 1);
        continue;
      }
      const reveal = clamp01(age / 1.1);
      const fade = age > 1.6 ? 1 - (age - 1.6) / 0.8 : 1;
      const drift = age * 46;
      const steps = 64;
      ctx.globalAlpha = 0.8 * fade;
      ctx.beginPath();
      for (let k = 0; k <= steps * reveal; k++) {
        const u = k / steps;
        let x = gst.x + drift + u * gst.len;
        let y = gst.y + Math.sin(u * Math.PI * 3) * 5 * gst.dir;
        for (const atU of [0.38, 0.78]) {
          const span = 0.14;
          if (u > atU && u < atU + span) {
            const a = ((u - atU) / span) * Math.PI * 2;
            x -= Math.sin(a) * 12 + ((u - atU) / span) * span * gst.len * 0.6;
            y -= (1 - Math.cos(a)) * 11 * gst.dir;
          }
        }
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  /* Titik di tepi papan dalam koordinat dunia (posisi diam). */
  private anchorOf(id: string, fx: number, fy: number): P | null {
    const rec = this.boards.get(id);
    const place = this.restPlace(id);
    if (!rec || !place) return null;
    return {
      x: place.x + (fx - place.fx) * rec.w * place.k,
      y: place.y + (fy - place.fy) * rec.h * place.k,
    };
  }

  private livePlace(id: string, rest: Place): Place {
    const L = this.live;
    if (id === "book") {
      const b = L.book;
      return { ...rest, x: b.x, y: b.y, rot: b.rot, scale: b.scale, fx: b.fx };
    }
    if (id === "contact") return { ...rest, x: L.mail.x, y: L.mail.y, rot: L.mail.rot, scale: L.mail.shown ? L.mail.scale : 0 };
    if (id === "repos") return { ...rest, ...L.paper };
    if (id === "certs") return { ...rest, ...L.certLabel };
    if (id.startsWith("env")) return { ...rest, ...L.env[Number(id.slice(3))] };
    if (id.startsWith("photo")) return { ...rest, ...L.photos[Number(id.slice(5)) - 1] };
    if (id.startsWith("fruit")) {
      const e = L.fruits[Number(id.slice(5))];
      return e ? { ...rest, x: e.x, y: e.y } : rest;
    }
    return rest;
  }

  /* Matriks papan dari piksel papan ke piksel layar. Dihitung sekali per frame untuk kanvas dan HTML. */
  private pose(rec: BoardRec) {
    if (rec.stamp === this.stamp || !this.shot) return;
    rec.stamp = this.stamp;
    if (rec.stale) this.measure(rec);
    const rest = this.restPlace(rec.id);
    if (!rest) {
      rec.visible = false;
      return;
    }
    const { s, tx, ty } = fit(this.shot.cam);
    const pl = this.livePlace(rec.id, rest);
    const scale = pl.scale * this.showOf(rec.id, this.shot.at);
    const m = s * pl.k * scale;
    const c = Math.cos(pl.rot) * m;
    const sn = Math.sin(pl.rot) * m;
    const pu = pl.fx * rec.w;
    const pv = pl.fy * rec.h;
    const e = s * pl.x + tx - (c * pu - sn * pv);
    const f = s * pl.y + ty - (sn * pu + c * pv);
    rec.mat = [c, sn, -sn, c, e, f];
    rec.k = m;
    const xs = [e, e + c * rec.w, e - sn * rec.h, e + c * rec.w - sn * rec.h];
    const ys = [f, f + sn * rec.w, f + c * rec.h, f + sn * rec.w + c * rec.h];
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    rec.visible =
      scale > 0.01 && maxX > -80 && minX < this.W + 80 && Math.max(...ys) > -80 && Math.min(...ys) < this.H + 80 && maxX - minX > 2;
  }

  private envOf(rec: BoardRec): InkEnv {
    const shot = this.shot as Shot;
    return { t: shot.t, frame: shot.frame, lw: Math.pow(Math.max(0.01, rec.k), -0.62), gust: shot.gust, live: shot.moving };
  }

  /* Menggambar permukaan semua elemen data-ink di satu papan, tepat di urutan lapisan yang memanggilnya. */
  private inkBoard(id: string) {
    const rec = this.boards.get(id);
    if (!rec || !this.shot) return;
    this.pose(rec);
    if (!rec.visible) return;
    const env = this.envOf(rec);
    const mail = this.live.mail;
    for (const item of rec.inks) poseInk(item, env, this.layersOn);
    for (const item of rec.inks) {
      if (id === "contact" && item.kind === "envelope") {
        item.open = mail.open;
        item.rise = mail.rise;
      }
      this.toBoard(rec);
      this.ctx.globalAlpha = item.late ? mail.late : 1;
      drawInk(this.ctx, item, env);
      styleInk(item);
    }
    this.ctx.globalAlpha = 1;
  }

  private toBoard(rec: BoardRec) {
    const d = this.dpr;
    const m = rec.mat;
    this.ctx.setTransform(m[0] * d, m[1] * d, m[2] * d, m[3] * d, m[4] * d, m[5] * d);
  }

  private inkBook() {
    const rec = this.boards.get("book");
    if (!rec || !this.shot) return;
    this.pose(rec);
    if (!rec.visible) return;
    const { ctx } = this;
    const { cover, leaf } = this.live.book;
    const env = this.envOf(rec);
    const faces = bookFaces(cover, leaf);
    const byPage = new Map<PageId, InkItem[]>();
    for (const item of rec.inks) {
      if (item.kind === "page") {
        const page = item.el.dataset.page as PageId;
        const face = faces[page];
        item.mat = face.mat;
        item.hidden = face.hidden;
        const [left, right] = face.clip;
        const clip = left + right > 0.5 ? `inset(-20px ${right.toFixed(1)}px -20px ${left.toFixed(1)}px)` : "none";
        const turn = face.mat ? `matrix(${face.mat.map((v) => v.toFixed(4)).join(",")})` : "none";
        /* opacity 0, bukan visibility hidden: halaman yang tertutup tetap terbaca oleh pembaca layar. */
        const css = face.hidden ? "hidden" : `${turn}|${clip}`;
        if (css !== item.css) {
          item.css = css;
          item.el.style.opacity = face.hidden ? "0" : "1";
          if (!face.hidden) {
            item.el.style.transform = turn;
            item.el.style.clipPath = clip;
          }
        }
        byPage.set(page, []);
        continue;
      }
      let page: InkItem | null = item.parent;
      while (page && page.kind !== "page") page = page.parent;
      if (!page) continue;
      poseInk(item, env, this.layersOn);
      byPage.get(page.el.dataset.page as PageId)?.push(item);
    }
    this.toBoard(rec);
    ctx.translate(PAGE_W, 0);
    drawBook(ctx, env, cover, leaf, (page) => {
      ctx.save();
      for (const item of byPage.get(page) ?? []) {
        this.toBoard(rec);
        drawInk(ctx, item, env);
        styleInk(item);
      }
      ctx.restore();
    });
  }

  private trackMotion(cam: Cam, now: number) {
    const prev = this.lastCam;
    const a = cam.rect;
    const b = prev?.rect;
    const moved = !b || Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) > a.w * 0.0004 || Math.abs(a.w / b.w - 1) > 0.0004;
    if (moved) this.stillSince = now;
    const want = !this.state.reduced && now - this.stillSince < 0.18;
    if (want !== this.layersOn) {
      this.layersOn = want;
      this.spacer.ownerDocument.documentElement.classList.toggle("tree-moving", want);
    }
  }

  private placeBoards() {
    const shot = this.shot;
    if (!shot) return;
    const late = this.live.mail.late.toFixed(2);
    for (const rec of this.boards.values()) {
      this.pose(rec);
      const m = rec.mat;
      /* Papan di luar layar dipindah jauh supaya tidak dilukis, tapi tetap bisa difokus. */
      const value = rec.visible
        ? `matrix(${m[0].toFixed(5)},${m[1].toFixed(5)},${m[2].toFixed(5)},${m[3].toFixed(5)},${m[4].toFixed(2)},${m[5].toFixed(2)})`
        : "translate(-200vw,-200vh)";
      if (value !== rec.last) {
        rec.last = value;
        rec.el.style.transform = value;
      }
      if (rec.id === "contact" && rec.late !== late) {
        rec.late = late;
        rec.el.style.setProperty("--late", late);
      }
      /* Huruf bertulisan tangan ikut bergoyang bersama garis kanvas selama kamera diam. */
      const boil = String(shot.frame);
      if (rec.visible && !this.layersOn && rec.k > 0.3 && boil !== rec.boil) {
        rec.boil = boil;
        rec.el.dataset.boil = boil;
      }
      if (!rec.shown) {
        rec.shown = true;
        rec.el.style.visibility = "visible";
      }
    }
  }
}
