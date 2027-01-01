"use client";

import { useEffect, useRef } from "react";
import { halus, jepit } from "./gulir";
import { bacaCuaca, mintaCuaca, saatBangun, tenaga, useKurangGerak } from "./toko";

/*
  Partikel hanya milik layar pertama. Ia mengalir searah angin di Mataram,
  berkerumun di tombol unduh yang disorot, dan terdorong saat tombolnya
  ditekan. Begitu halaman digulir, partikelnya berkumpul membentuk kartu
  nama, lalu kartu aslinya mengambil tempatnya.
*/

type Titik = { x: number; y: number };
export const isyarat: { tarik: Titik | null; letup: (Titik & { t: number }) | null } = { tarik: null, letup: null };

const VERTEX = `
attribute vec4 aS; attribute vec4 aA;
uniform vec2 uRes, uDir, uMouse, uTarik, uLetup, uC, uSkala; uniform float uT, uDrift, uMouseF, uTarikF, uLetupF, uMix, uTerang, uPR;
varying float vA, vT;
void main(){
  float L = length(uRes) * 1.12;
  float x = (fract(aS.x + uDrift * (.5 + .9 * aS.z)) - .5) * L;
  float g = aS.y * L;
  float y = g - .5 * L
    + 120. * sin(x * .0026 + g * .0032 + uT * .11)
    + 46. * sin(x * .0061 - g * .0071 + uT * .08);
  /* Hembusan: bagian arus yang terang berjalan lebih cepat dari partikelnya. */
  float hembus = .5 + .5 * sin(x * .0052 - g * .011 - uDrift * 26. + uT * .5);
  vec2 p = uRes * .5 + vec2(uDir.x * x - uDir.y * y, uDir.y * x + uDir.x * y);
  vec2 d = p - uMouse; float r = length(d) + .001;
  p += d / r * 84. * uMouseF * exp(-r * r / 22000.);
  vec2 h = p - uTarik; float hr = length(h * vec2(.62, 1.)) + .001;
  float dekat = uTarikF * step(.35, aS.z + aS.w * .5) * exp(-pow(hr / 330., 2.));
  float sudut = uT * (1.2 + aS.z) + aS.w * 40.;
  p = mix(p, uTarik + vec2(cos(sudut) * (128. + 46. * aS.z), sin(sudut) * (40. + 20. * aS.z)), dekat * .9);
  vec2 l = p - uLetup; float lr = length(l) + .001;
  p += l / lr * 130. * (1. - uLetupF) * exp(-pow((lr - uLetupF * 1500.) / 120., 2.));
  float ukuran = mix(1.2, 2.5, aS.z) * mix(.85, 1.3, hembus);
  float terang = uTerang * mix(.16, 1., hembus * hembus) * mix(.45, 1., aS.z);
  vT = step(.93, aS.w);

  float m = smoothstep(aS.z * .4, aS.z * .4 + .6, uMix);
  p = mix(p, uC + aA.xy * uSkala, m);
  vT = mix(vT, aA.w, m);
  ukuran = mix(ukuran, 1.9, m);
  terang = mix(terang, uTerang, m);
  vA = terang;
  gl_Position = vec4(p / uRes * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = ukuran * uPR;
}`;

const FRAGMENT = `
precision mediump float; varying float vA, vT;
void main(){
  float a = smoothstep(.5, .32, length(gl_PointCoord - .5)) * vA;
  if (a < .01) discard;
  gl_FragColor = vec4(mix(vec3(.949, .957, .961), vec3(.608, .847, 1.), vT) * a, a);
}`;

function acak(benih: number) {
  return () => ((benih = (benih * 16807) % 2147483647) - 1) / 2147483646;
}

/* Bidang kartu dalam satuan -1..1: bingkai, foto kecil di kiri atas, segel, dua baris nama, dan tanda tangan. */
function titikKartu() {
  const R = acak(6);
  const hasil: number[][] = [];
  const kotak = (x0: number, y0: number, x1: number, y1: number, n: number, warna: number) => {
    for (let i = 0; i < n; i++) hasil.push([x0 + (x1 - x0) * R(), y0 + (y1 - y0) * R(), 0, warna]);
  };
  for (const [x0, y0, x1, y1] of [[-1, -1, 1, -0.99], [-1, 0.99, 1, 1], [-1, -1, -0.985, 1], [0.985, -1, 1, 1]]) kotak(x0, y0, x1, y1, 1400, 1);
  kotak(-0.86, -0.91, 0, -0.19, 4600, 0);
  kotak(-0.86, -0.91, 0, -0.19, 1100, 1);
  for (let i = 0; i < 1500; i++) {
    const a = R() * Math.PI * 2;
    const r = Math.sqrt(R());
    hasil.push([0.62 + Math.cos(a) * r * 0.24, -0.76 + Math.sin(a) * r * 0.15, 0, 1]);
  }
  kotak(-0.86, 0, 0.04, 0.1, 2000, 1);
  kotak(-0.86, 0.18, 0.52, 0.28, 2700, 1);
  kotak(-0.86, 0.39, 0.62, 0.42, 900, 0);
  for (let i = 0; i < 1500; i++) {
    const s = R();
    hasil.push([0.1 + s * 0.74, 0.82 + Math.sin(s * 19) * 0.055 * (1.2 - s) + R() * 0.012, 0, 1]);
  }
  return hasil;
}

export function Latar() {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const kurang = useKurangGerak();
  const gambarUlang = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = kanvas.current;
    const gl = canvas?.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!canvas || !gl) return;

    const program = gl.createProgram()!;
    for (const [jenis, sumber] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(jenis)!;
      gl.shaderSource(shader, sumber);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Latar partikel tidak bisa dibuat di peramban ini.");
      return;
    }
    gl.useProgram(program);

    const kecil = matchMedia("(max-width: 700px)").matches;
    const N = kecil ? 9000 : 20000;
    const ARUS = kecil ? 40 : 62;
    const R = acak(41);
    const kartu = titikKartu();
    const isi = new Float32Array(N * 8);
    for (let i = 0; i < N; i++) {
      const arus = Math.floor(R() * ARUS);
      isi.set([R(), (arus + 0.5 + (R() - 0.5) * 0.05) / ARUS, R() ** 1.6, R(), ...kartu[Math.floor(R() * kartu.length)]], i * 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, isi, gl.STATIC_DRAW);
    ["aS", "aA"].forEach((nama, i) => {
      const lokasi = gl.getAttribLocation(program, nama);
      gl.enableVertexAttribArray(lokasi);
      gl.vertexAttribPointer(lokasi, 4, gl.FLOAT, false, 32, i * 16);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const lokasi: Record<string, WebGLUniformLocation | null> = {};
    const u = (nama: string) => (lokasi[nama] ??= gl.getUniformLocation(program, nama));

    let W = 0;
    let H = 0;
    let pr = 1;
    const ukur = () => {
      pr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth;
      H = innerHeight;
      canvas.width = W * pr;
      canvas.height = H * pr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const kartuAsli = document.querySelector<HTMLElement>(".kartu-tombol");
    const kurangGerak = matchMedia("(prefers-reduced-motion: reduce)");
    let arahX = 0.94;
    let arahY = 0.34;
    let waktu = 0;
    let drift = 0;
    let mix = 0;
    let wujud = 0;
    let tarik = 0;
    let titikTarik: Titik = { x: -999, y: -999 };
    let gulir = scrollY;
    let mx = -999;
    let my = -999;
    let tikus = 0;
    let sasaranTikus = 0;
    let lalu = 0;
    let bingkai = 0;

    const gambar = (dt: number) => {
      const cuaca = bacaCuaca();
      const angin = cuaca && cuaca !== "gagal" ? cuaca : null;
      if (angin) {
        /* Arah meteorologi menyebut asal angin, jadi alirannya ke arah sebaliknya. */
        const ke = ((angin.dari + 180) * Math.PI) / 180;
        const k = dt ? Math.min(1, dt * 0.6) : 1;
        arahX += (Math.sin(ke) - arahX) * k;
        arahY += (-Math.cos(ke) - arahY) * k;
        const n = Math.hypot(arahX, arahY) || 1;
        arahX /= n;
        arahY /= n;
      }
      const geser = Math.min(60, Math.abs(scrollY - gulir));
      gulir = scrollY;
      const laju = dt * tenaga();
      waktu += laju;
      drift += ((20 + Math.min(40, angin?.angin ?? 6) * 3.2) * laju + geser * 0.35) / (Math.hypot(W, H) * 1.12);

      const lembut = dt ? 1 - Math.exp(-dt * 9) : 1;
      const tempat = kartuAsli?.getBoundingClientRect();
      /* 0 saat layar pertama utuh, 1 saat kartunya sampai di tengah layar. */
      const s = tempat && !kurangGerak.matches ? jepit(1 - (tempat.top + tempat.height / 2 - H * 0.56) / (H * 0.95)) : 0;
      mix += (halus(0.12, 0.8, s) - mix) * lembut;
      wujud += (halus(0.8, 0.98, s) - wujud) * lembut;
      kartuAsli?.style.setProperty("--wujud", kurangGerak.matches ? "1" : wujud.toFixed(3));
      canvas.style.opacity = kurangGerak.matches ? String(jepit(1 - scrollY / (H * 0.7))) : String(jepit(2.3 - scrollY / H));
      if (tempat) {
        gl.uniform2f(u("uC"), tempat.left + tempat.width / 2, tempat.top + tempat.height / 2);
        gl.uniform2f(u("uSkala"), tempat.width / 2, tempat.height / 2);
      }

      if (isyarat.tarik) titikTarik = isyarat.tarik;
      tarik += ((isyarat.tarik ? 1 : 0) - tarik) * (dt ? 1 - Math.exp(-dt * 4) : 1);
      const letup = isyarat.letup ? jepit((performance.now() - isyarat.letup.t) / 1100) : 1;
      tikus += ((isyarat.tarik ? 0 : sasaranTikus) - tikus) * lembut;

      gl.uniform2f(u("uRes"), W, H);
      gl.uniform2f(u("uDir"), arahX, arahY);
      gl.uniform2f(u("uMouse"), mx, my);
      gl.uniform1f(u("uMouseF"), tikus);
      gl.uniform1f(u("uT"), waktu);
      gl.uniform1f(u("uDrift"), drift);
      gl.uniform2f(u("uTarik"), titikTarik.x, titikTarik.y);
      gl.uniform1f(u("uTarikF"), dt ? tarik : 0);
      gl.uniform2f(u("uLetup"), isyarat.letup?.x ?? -999, isyarat.letup?.y ?? -999);
      gl.uniform1f(u("uLetupF"), dt ? letup : 1);
      gl.uniform1f(u("uMix"), mix);
      gl.uniform1f(u("uTerang"), 0.95 * (1 - wujud));
      gl.uniform1f(u("uPR"), pr);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, N);
    };

    const diam = () => kurangGerak.matches || tenaga() === 0;
    const jalan = (kini: number) => {
      bingkai = 0;
      const dt = Math.min(0.05, (kini - lalu) / 1000 || 0.016);
      lalu = kini;
      gambar(kurangGerak.matches ? 0 : dt);
      if (scrollY > H * 2.4) return;
      if (!diam() && !document.hidden) bingkai = requestAnimationFrame(jalan);
    };
    const minta = () => {
      if (!bingkai) bingkai = requestAnimationFrame(jalan);
    };
    gambarUlang.current = minta;

    const gerak = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mx = e.clientX;
      my = e.clientY;
      sasaranTikus = 1;
    };
    const pergi = () => (sasaranTikus = 0);
    const ubahUkuran = () => {
      ukur();
      minta();
    };

    ukur();
    mintaCuaca();
    minta();
    addEventListener("resize", ubahUkuran);
    const lepas = saatBangun(minta);
    addEventListener("pointermove", gerak, { passive: true });
    document.documentElement.addEventListener("pointerleave", pergi);
    document.addEventListener("visibilitychange", minta);
    return () => {
      cancelAnimationFrame(bingkai);
      gambarUlang.current = () => {};
      removeEventListener("resize", ubahUkuran);
      lepas();
      removeEventListener("pointermove", gerak);
      document.documentElement.removeEventListener("pointerleave", pergi);
      document.removeEventListener("visibilitychange", minta);
    };
  }, []);

  useEffect(() => gambarUlang.current(), [kurang]);

  return <canvas ref={kanvas} className="latar" aria-hidden="true" />;
}
