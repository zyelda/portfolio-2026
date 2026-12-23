/*
  Tata letak dunia gambar. Satuan dunia: garis tanah di y = 0, batang pohon
  di x = 0, y negatif ke atas. Semua angka di sini dipakai engine untuk
  menggambar dan untuk menempatkan papan isi (DOM) di tempat yang sama.
*/

export const GUIDE_START_X = -1150;
export const GUIDE_STOP_X = -232;
export const POST_X = -590;
export const GUIDE_POST_X = -505;
export const GIRL_X = -168;
export const BOY_X = -122;
export const MAILBOX_X = 560;
/* Tempat anak berdiri saat mengambil surat, dan tinggi amplop yang dipegangnya. */
export const MAIL_KID_X = 500;
export const MAIL_HELD_Y = -40;
export const MAIL_WORLD = 27;

/* Buku: dua halaman 400 x 540 piksel, satu halaman selebar 26 satuan dunia. */
export const PAGE_W = 400;
export const PAGE_H = 540;
export const PAGE_WORLD = 26;
export const BOOK_K = PAGE_WORLD / PAGE_W;
export const BOOK_HELD_Y = -41;

/* Catatan di batang: papan 360 x 330 piksel, tujuh slot. Dipakai juga oleh komponen. */
export const WALL_W = 360;
export const WALL_H = 330;
const WALL_WORLD = 120;
const WALL_TOP = -110;
export const NOTE_SLOTS = [
  { x: 66, y: 88, r: -5 },
  { x: 180, y: 80, r: 3 },
  { x: 294, y: 92, r: -2 },
  { x: 120, y: 182, r: 4 },
  { x: 242, y: 176, r: -4 },
  { x: 70, y: 272, r: 2 },
  { x: 290, y: 268, r: -3 },
] as const;

export function slotWorld(i: number) {
  const s = NOTE_SLOTS[i % NOTE_SLOTS.length];
  const k = WALL_WORLD / WALL_W;
  return { x: -WALL_WORLD / 2 + s.x * k, y: WALL_TOP + s.y * k };
}

/* Amplop sertifikat menggantung di dahan kiri atas. */
export const ENVELOPE_TS = [0.25, 0.45, 0.65, 0.85];
export const ENVELOPE_STRINGS = [34, 56, 30, 52];

/*
  Lima buah media sosial, masing-masing di dahan utama yang berbeda. Di layar
  sempit titiknya lebih dekat ke batang supaya kelimanya muat sekaligus.
*/
type FruitSpot = { limb: string; t: number; hang: number };
export function fruitSpots(narrow: boolean): FruitSpot[] {
  return narrow
    ? [
        { limb: "left3", t: 0.1, hang: 50 },
        { limb: "top4", t: 0.35, hang: 46 },
        { limb: "right3", t: 0.2, hang: 50 },
        { limb: "notes", t: 0.78, hang: 50 },
        { limb: "fruit", t: 0.22, hang: 52 },
      ]
    : [
        { limb: "left3", t: 0.5, hang: 50 },
        { limb: "top4", t: 0.5, hang: 46 },
        { limb: "right3", t: 0.55, hang: 50 },
        { limb: "notes", t: 0.86, hang: 50 },
        { limb: "fruit", t: 0.58, hang: 52 },
      ];
}
export const FRUIT_R = 17;
export const fruitWorld = (narrow: boolean) => (narrow ? 84 : 68);

/* Foto di jemuran. */
export const PHOTO_US = [0.15, 0.32, 0.5, 0.68, 0.85];

type BoardSpec = {
  /* Lebar papan di dunia. */
  world: number;
  /* Titik tumpu sebagai pecahan ukuran papan (0..1). */
  fx: number;
  fy: number;
  /* Posisi titik tumpu di dunia. */
  x: number;
  y: number;
};

/*
  Posisi diam setiap papan. Untuk layar sempit beberapa papan ditumpuk
  di atas bendanya, bukan di sampingnya, supaya tetap muat dibaca.
*/
export function staticSpec(id: string, narrow: boolean): BoardSpec | null {
  switch (id) {
    case "path":
      return { world: 280, fx: 0.5, fy: 0, x: POST_X, y: -338 };
    case "music":
      return narrow
        ? { world: 116, fx: 0.5, fy: 1, x: 168, y: -258 }
        : { world: 112, fx: 0, fy: 1, x: 236, y: -236 };
    case "listen":
      return narrow
        ? { world: 60, fx: 0.5, fy: 0, x: 210, y: -250 }
        : { world: 74, fx: 0.5, fy: 0, x: 304, y: -222 };
    case "coding":
      return { world: 48, fx: 0.5, fy: 0, x: MAILBOX_X, y: -56 };
    case "guest":
      return { world: 156, fx: 0.5, fy: 1, x: -166, y: -138 };
    case "stick":
      return { world: 60, fx: 0.5, fy: 0, x: GIRL_X - 52, y: -66 };
    case "wall":
      return { world: WALL_WORLD, fx: 0.5, fy: 0, x: 0, y: WALL_TOP };
    case "bird":
      return narrow
        ? { world: 150, fx: 0.5, fy: 0, x: 2, y: -1112 }
        : { world: 172, fx: 0.5, fy: 0, x: 4, y: -1112 };
    case "birdsay":
      return narrow
        ? { world: 146, fx: 0.5, fy: 1, x: -2, y: -1194 }
        : { world: 140, fx: 1, fy: 1, x: -26, y: -1176 };
    case "social":
      return { world: narrow ? 122 : 104, fx: 0.5, fy: 0, x: -3, y: -552 };
    default:
      return null;
  }
}
