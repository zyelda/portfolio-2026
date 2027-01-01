"use client";

import { useEffect, useRef } from "react";
import { saatBangun, tenaga, useKurangGerak } from "./toko";

/*
  Relief arus yang mengalir. Bingkai pertamanya sama dengan arus.webp, karena
  keduanya dari rumus yang sama: arus.bin menyimpan medan lengkungnya sebagai
  kisi kecil, dan shader menghitung punggung gelombang serta cahayanya dari
  situ. Gambar webp tetap di bawahnya untuk peramban tanpa WebGL2 dan untuk
  pengunjung yang mengurangi gerak.
*/

const LEBAR = 1800;
const TINGGI = 1200;
const KISI = 30;
const KOLOM = 61;
const BARIS = 41;
const SKALA = [279.633762, 0.996269473, 0.0691582701];
const RIAK = 4;

const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uMedan; uniform vec2 uLayar; uniform float uSkala, uT; uniform vec3 uWarna, uSentuh; uniform vec4 uRiak[${RIAK}];
out vec4 warna;
vec4 bobot(float t){ float s = 1. - t; return vec4(s*s*s, 3.*t*t*t - 6.*t*t + 4., 3.*s*s*s - 6.*s*s + 4., t*t*t) / 6.; }
vec4 turunan(float t){ float s = 1. - t; return vec4(-s*s, 3.*t*t - 4.*t, 4.*s - 3.*s*s, t*t) * .5; }
void main(){
  vec2 p = (vec2(gl_FragCoord.x, uLayar.y - gl_FragCoord.y) - uLayar * .5) / uSkala + vec2(${LEBAR / 2}., ${TINGGI / 2}.);
  /* Interpolasi B-spline beserta turunannya, supaya cahayanya halus tanpa menghitung tiga kali. */
  vec2 k = (p + 46. * vec2(sin(uT * .06), sin(uT * .045))) / ${KISI}.;
  ivec2 i = ivec2(floor(k)); vec2 t = fract(k);
  vec4 bx = bobot(t.x), by = bobot(t.y), dx = turunan(t.x), dy = turunan(t.y);
  vec3 m = vec3(0.); vec2 mx = vec2(0.), my = vec2(0.);
  for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++) {
    vec3 c = texelFetch(uMedan, clamp(i + ivec2(a - 1, b - 1), ivec2(0), ivec2(${KOLOM - 1}, ${BARIS - 1})), 0).rgb;
    m += c * bx[a] * by[b]; mx += c.xy * dx[a] * by[b]; my += c.xy * bx[a] * dy[b];
  }
  mx /= ${KISI}.; my /= ${KISI}.;
  float f = p.y * .93 + p.x * .33 + m.x - uT * 11.;
  vec2 g = vec2(.33 + mx.x, .93 + my.x);
  vec2 d = p - uSentuh.xy; float n = uSentuh.z * exp(-dot(d, d) / 33800.);
  f += n; g -= n * d / 16900.;
  for (int r = 0; r < ${RIAK}; r++) {
    vec4 q = uRiak[r]; if (q.w == 0.) continue;
    vec2 e = p - q.xy; float j = length(e) + .001, u = j - q.z * 560.;
    float h = q.w * exp(-q.z * 1.7) * exp(-u * u / 9000.);
    f += h * sin(u / 27.); g += e / j * h * (cos(u / 27.) / 27. - u / 4500. * sin(u / 27.));
  }
  float s = f / 15.5 + 1.6 * sin(f / 61.);
  vec2 z = cos(s) * (1. / 15.5 + 1.6 / 61. * cos(f / 61.)) * g * m.y + sin(s) * vec2(mx.y, my.y);
  float v = clamp(.5 + .42 * tanh(-(z.x * .55 + z.y * .83) * 14.404) + m.z, 0., 1.);
  /* Campuran soft-light yang sama dengan CSS. */
  vec3 terang = mix(((16. * uWarna - 12.) * uWarna + 4.) * uWarna, sqrt(uWarna), step(.25, uWarna));
  warna = vec4(v <= .5 ? uWarna - (1. - 2. * v) * uWarna * (1. - uWarna) : uWarna + (2. * v - 1.) * (terang - uWarna), 1.);
}`;

type Penerima = (x: number, y: number, kuat: number) => void;
const penerima = new Set<Penerima>();
/* Satu riak dari titik di layar, untuk semua bidang arus yang sedang terlihat. */
export const riakkan: Penerima = (x, y, kuat) => penerima.forEach((fn) => fn(x, y, kuat));

let medan: Promise<Float32Array> | null = null;
const ambilMedan = () =>
  (medan ??= fetch("/tekstur/arus.bin")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((b) => {
      const v = new DataView(b);
      return Float32Array.from({ length: b.byteLength / 2 }, (_, i) => (v.getInt16(i * 2, true) / 32767) * SKALA[i % 3]);
    })
    .catch((e) => {
      medan = null;
      throw e;
    }));

/*
  mengalir: bergerak sendiri selama pengunjung aktif. Tanpa itu, bidangnya diam
  dan hanya menjawab riak dan kursor. deras: pengali kecepatan alirannya.
*/
export function Arus({ mengalir = true, deras = 1, className = "" }: { mengalir?: boolean; deras?: number; className?: string }) {
  const wadah = useRef<HTMLDivElement>(null);
  const laju = useRef(deras);
  const kurang = useKurangGerak();

  useEffect(() => {
    laju.current = deras;
  }, [deras]);

  useEffect(() => {
    const el = wadah.current;
    if (!el || kurang) return;
    let bongkar = () => {};
    let batal = false;

    const pasang = (isi: Float32Array) => {
      if (batal) return;
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
      if (!gl) return;
      const program = gl.createProgram()!;
      for (const [jenis, sumber] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const s = gl.createShader(jenis)!;
        gl.shaderSource(s, sumber);
        gl.compileShader(s);
        gl.attachShader(program, s);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return console.warn("Relief arus memakai gambar diam di peramban ini.");
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, KOLOM, BARIS, 0, gl.RGB, gl.FLOAT, isi);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const u = (nama: string) => gl.getUniformLocation(program, nama);
      const [uLayar, uSkala, uT, uSentuh, uRiak] = ["uLayar", "uSkala", "uT", "uSentuh", "uRiak"].map(u);
      const rgb = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)!.slice(0, 3).map((n) => Number(n) / 255);
      gl.uniform3f(u("uWarna"), rgb[0], rgb[1], rgb[2]);

      /* Gelombangnya lembut, jadi cukup digambar pada 60% ukuran layar. Turun lagi kalau perangkat kewalahan. */
      let mutu = 0.6;
      let lambat = 0;
      let W = 0;
      let H = 0;
      let bingkai = 0;
      let lalu = 0;
      let waktu = 0;
      let kini = laju.current;
      let terlihat = false;
      let mx = 0;
      let my = 0;
      let sx = 0;
      let sy = 0;
      let dorong = 0;
      const riak: { x: number; y: number; t: number; kuat: number }[] = [];

      const ukur = () => {
        W = el.clientWidth;
        H = el.clientHeight;
        c.width = Math.max(1, Math.round(W * mutu));
        c.height = Math.max(1, Math.round(H * mutu));
        gl.viewport(0, 0, c.width, c.height);
        gl.uniform2f(uLayar, c.width, c.height);
        gl.uniform1f(uSkala, Math.max(W / LEBAR, H / TINGGI) * mutu);
      };
      const lukis = (saat: number) => {
        bingkai = 0;
        const jeda = (saat - lalu) / 1000;
        const dt = Math.min(0.05, jeda || 0.016);
        lalu = saat;
        if (jeda > 0.028 && jeda < 0.2) lambat++;
        else lambat = Math.max(0, lambat - 0.5);
        if (lambat > 24 && mutu > 0.3) {
          mutu *= 0.7;
          lambat = 0;
          ukur();
        }
        const hidup = mengalir ? tenaga() : 0;
        kini += (laju.current - kini) * Math.min(1, dt * 5);
        waktu += dt * hidup * kini;
        sx += (mx - sx) * Math.min(1, dt * 7);
        sy += (my - sy) * Math.min(1, dt * 7);
        dorong *= Math.exp(-dt * 1.6);
        while (riak.length && (saat - riak[0].t) / 1000 > 3.2) riak.shift();

        const r = el.getBoundingClientRect();
        const skala = Math.max(W / LEBAR, H / TINGGI);
        const ke = (x: number, y: number) => [(x - r.left - W / 2) / skala + LEBAR / 2, (y - r.top - H / 2) / skala + TINGGI / 2] as const;
        gl.uniform1f(uT, waktu);
        gl.uniform3f(uSentuh, ...ke(sx, sy), dorong);
        gl.uniform4fv(uRiak, Array.from({ length: RIAK }, (_, i) => (riak[i] ? [...ke(riak[i].x, riak[i].y), (saat - riak[i].t) / 1000, riak[i].kuat] : [0, 0, 0, 0])).flat());
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!c.isConnected) {
          el.append(c);
          el.dataset.hidup = "";
        }
        if (terlihat && !document.hidden && (hidup > 0 || riak.length || dorong > 0.2)) minta();
      };
      const minta = () => {
        if (!bingkai) bingkai = requestAnimationFrame(lukis);
      };
      const bangun = () => terlihat && mengalir && minta();
      const terima: Penerima = (x, y, kuat) => {
        if (!terlihat) return;
        if (riak.length === RIAK) riak.shift();
        riak.push({ x, y, t: performance.now(), kuat: kuat * 26 });
        minta();
      };
      const gerak = (e: PointerEvent) => {
        if (!terlihat || e.pointerType === "touch") return;
        const r = el.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        if (dorong < 0.5) [sx, sy] = [e.clientX, e.clientY];
        dorong = Math.min(34, dorong + Math.hypot(e.clientX - mx, e.clientY - my) * 0.05);
        [mx, my] = [e.clientX, e.clientY];
        minta();
      };
      const lihat = new IntersectionObserver(([e]) => {
        terlihat = e.isIntersecting;
        if (terlihat) minta();
      });
      const ukuran = new ResizeObserver(() => {
        ukur();
        minta();
      });
      lihat.observe(el);
      ukuran.observe(el);
      penerima.add(terima);
      const lepas = saatBangun(bangun);
      addEventListener("pointermove", gerak, { passive: true });
      document.addEventListener("visibilitychange", bangun);
      bongkar = () => {
        cancelAnimationFrame(bingkai);
        lihat.disconnect();
        ukuran.disconnect();
        penerima.delete(terima);
        lepas();
        removeEventListener("pointermove", gerak);
        document.removeEventListener("visibilitychange", bangun);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        c.remove();
        delete el.dataset.hidup;
      };
    };
    ambilMedan().then(pasang, () => {});
    return () => {
      batal = true;
      bongkar();
    };
  }, [kurang, mengalir]);

  return <div ref={wadah} className={`arus ${className}`} aria-hidden="true" />;
}
