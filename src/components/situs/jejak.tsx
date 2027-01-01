"use client";

import { useEffect, useMemo, useRef } from "react";
import { halus, jepit, keTitik, useGulir } from "./gulir";
import { baca, tulisWaktu, useIsi } from "./isi";
import { TEKS } from "./teks";
import { saatBangun, tenaga, useBahasa, useKurangGerak } from "./toko";

/* "2023" di awal berarti Januari 2023. */
const angka = (waktu: string) => {
  const [tahun, bulan] = waktu.split("-").map(Number);
  return tahun + ((bulan || 1) - 1) / 12;
};

const DIAM = 0.95;

/*
  Perjalanan sebagai jalan yang ditempuh, bukan daftar. Menggulir berarti
  berjalan maju: angka tahun didekati lalu dilewati, dan tiap peristiwa
  berhenti sebentar di depan mata. Tiang cahaya di tepi jalan adalah minggu
  yang benar-benar dilalui, setinggi jumlah kontribusi GitHub minggu itu. Ia
  tumbuh dan menyala saat didekati. Cahaya yang berlari di tepi jalan dan debu
  yang memanjang mengikuti kecepatan pengunjung menggulir.
*/
export function Jejak() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].jejak;
  const { isi, minggu, kini } = useIsi();
  const kurang = useKurangGerak();
  const bagian = useRef<HTMLElement>(null);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<(HTMLLIElement | null)[]>([]);
  const judul = useRef<HTMLHeadingElement>(null);
  const gambar = useRef<(p: number) => void>(() => {});
  const posisi = useRef(0);
  const lompat = useRef<HTMLDivElement>(null);

  const peristiwa = useMemo(() => {
    const rentang = (a: string, b: string) => (a === b ? tulisWaktu(a, bahasa) : `${tulisWaktu(a, bahasa)} ${t.sampai} ${b ? tulisWaktu(b, bahasa) : t.kini}`);
    const terbit = isi.sertifikat.map((s) => s.tanggal).sort();
    const daftar = isi.jejak.map((j) => ({ id: j.id, w: angka(j.mulai), waktu: rentang(j.mulai, j.selesai), judul: baca(j.judul, bahasa), teks: baca(j.isi, bahasa) }));
    if (terbit.length) daftar.push({ id: "sertifikat", w: angka(terbit.at(-1)!), waktu: rentang(terbit[0], terbit.at(-1)!), judul: t.sertifikat(terbit.length), teks: [...new Set(isi.sertifikat.map((s) => s.penerbit).filter(Boolean))].join(", ") });
    daftar.sort((x, y) => x.w - y.w);
    daftar.push({ id: "kini", w: kini, waktu: t.sekarang, judul: baca(isi.profil.status, bahasa) || t.lanjut, teks: baca(isi.profil.bio, bahasa) });
    return daftar;
  }, [bahasa, t, isi, kini]);

  /* Letak tiap tahun dan peristiwa di sepanjang jalan, urut menurut waktunya. */
  const peta = useMemo(() => {
    const awal = Math.floor(peristiwa[0].w);
    const tahun = Array.from({ length: Math.floor(kini) - awal + 1 }, (_, i) => ({ w: awal + i, tahun: awal + i, i: -1 }));
    const semua = [...tahun, ...peristiwa.map((p, i) => ({ w: p.w, tahun: 0, i }))].sort((a, b) => a.w - b.w || b.tahun - a.tahun);
    const titik: ((typeof semua)[number] & { z: number })[] = [];
    for (const s of semua) titik.push({ ...s, z: (titik.at(-1)?.z ?? 1.1) + (s.tahun ? 1.05 : 1.5) });
    const keZ = (w: number) => {
      const k = titik.findIndex((q) => q.w >= w);
      if (k <= 0) return titik[0].z;
      const [a, b] = [titik[k - 1], titik[k]];
      return a.z + ((w - a.w) / Math.max(0.001, b.w - a.w)) * (b.z - a.z);
    };
    return { titik, tiang: minggu.filter((m) => m.w >= awal).map((m) => ({ z: keZ(m.w), n: m.n })), henti: [0, ...titik.filter((q) => q.i >= 0).map((q) => q.z - DIAM)] };
  }, [peristiwa, minggu, kini]);

  useEffect(() => {
    const c = kanvas.current;
    const x = c?.getContext("2d");
    if (!c || !x || kurang) return;
    let W = 0;
    let H = 0;
    let bingkai = 0;
    let kamera = -1;
    let menoleh = 0;
    let arah = 0;
    let waktu = 0;
    let lalu = 0;
    let laju = 0;
    const huruf = getComputedStyle(document.body).fontFamily;
    const belokX = (z: number) => Math.sin(z * 0.62) * 0.85 + Math.sin(z * 0.27) * 0.5;
    const naik = (z: number) => Math.sin(z * 0.5) * 0.16;
    const debu = Array.from({ length: 110 }, (_, i) => {
      const a = Math.sin(i * 91.7) * 43758.5;
      const b = Math.sin(i * 47.3) * 24634.6;
      return { x: (a - Math.floor(a) - 0.5) * 5.4, y: 0.02 + (b - Math.floor(b)) * 1.5, z: (i * 0.61803) % 1 };
    });
    const pijar = document.createElement("canvas");
    pijar.width = pijar.height = 64;
    const px2 = pijar.getContext("2d")!;
    const warna = px2.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, a] of [[0, 1], [0.12, 0.75], [0.35, 0.22], [1, 0]]) warna.addColorStop(r, `rgb(155 216 255 / ${a})`);
    px2.fillStyle = warna;
    px2.fillRect(0, 0, 64, 64);

    const ukur = () => {
      const pr = Math.min(devicePixelRatio || 1, 2);
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = W * pr;
      c.height = H * pr;
      x.setTransform(pr, 0, 0, pr, 0, 0);
    };

    const lukis = (saat: number) => {
      bingkai = 0;
      const dt = Math.min(0.05, (saat - lalu) / 1000 || 0.016);
      lalu = saat;
      const hidup = tenaga();
      waktu += dt * hidup;
      const sebelumnya = kamera;
      const p = posisi.current;
      const { henti, titik, tiang } = peta;
      const ruas = Math.min(henti.length - 2, Math.floor(p * (henti.length - 1)));
      const f = p * (henti.length - 1) - ruas;
      const tuju = henti[ruas] + (henti[ruas + 1] - henti[ruas]) * halus(0.12, 0.8, f) + 0.05 * f;
      if (kamera < 0) kamera = tuju;
      kamera += (tuju - kamera) * 0.16;
      menoleh += (arah - menoleh) * 0.08;
      if (sebelumnya >= 0) laju += (Math.min(1.6, (kamera - sebelumnya) / dt) - laju) * 0.12;

      const F = Math.min(W * 0.95, H) * 0.86;
      const ufuk = H * 0.5;
      const kx = belokX(kamera);
      const ky = naik(kamera) + 0.42;
      const serong = (belokX(kamera + 1.2) - kx) / 1.2 + menoleh * 0.1;
      const ke = (wx: number, wy: number, z: number) => {
        const dz = z - kamera;
        return [W / 2 + ((wx - kx - serong * dz) * F) / dz, ufuk + ((ky - wy) * F) / dz, dz] as const;
      };
      const redup = (dz: number) => halus(7.5, 2.5, dz) * halus(0.08, 0.5, dz);

      x.clearRect(0, 0, W, H);
      x.lineCap = "round";
      x.textAlign = "center";
      x.textBaseline = "alphabetic";

      const cahaya = (cx: number, cy: number, r: number, a: number) => {
        x.globalAlpha = a;
        x.drawImage(pijar, cx - r, cy - r, r * 2, r * 2);
      };
      const setir = Math.max(-0.05, Math.min(0.05, serong * -0.045));
      x.save();
      x.translate(W / 2, ufuk);
      x.rotate(setir);
      x.translate(-W / 2, -ufuk);

      x.strokeStyle = "#dfe9ee";
      for (const d of debu) {
        const dz = 0.3 + ((((d.z * 6 - kamera - waktu * 0.12) % 6) + 6) % 6);
        const z = kamera + dz;
        const [ax, ay] = ke(belokX(z) + d.x, naik(z) + d.y, z);
        const ekor = 0.012 + Math.abs(laju) * 0.24;
        const [bx, by] = ke(belokX(z) + d.x, naik(z) + d.y, z + ekor);
        x.globalAlpha = redup(dz) * 0.55;
        x.lineWidth = Math.min(2.6, 1.5 / dz);
        x.beginPath();
        x.moveTo(ax, ay);
        x.lineTo(bx, by);
        x.stroke();
      }

      for (const q of [...titik].reverse()) {
        if (!q.tahun) continue;
        const dz = q.z - kamera;
        if (dz < 0.16 || dz > 3.1) continue;
        const [px, py] = ke(belokX(q.z), naik(q.z) + 0.04, q.z);
        const besar = (F * 0.62) / dz;
        x.globalAlpha = halus(3.1, 1.6, dz) * halus(0.16, 0.8, dz) * 0.95;
        x.fillStyle = "#2c3f4b";
        x.font = `700 ${besar}px ${huruf}`;
        x.fillText(String(q.tahun), px, py);
      }

      for (let l = -4; l <= 4; l++) {
        const tepi = Math.abs(l) === 4;
        let sebelum: readonly [number, number, number] | null = null;
        for (let i = 0; i <= 60; i++) {
          const dz = 0.16 + Math.pow(i / 60, 1.7) * 7.3;
          const z = kamera + dz;
          const q = ke(belokX(z) + l * 0.115, naik(z), z);
          if (sebelum) {
            x.globalAlpha = redup(dz) * (tepi ? 0.95 : 0.34);
            x.strokeStyle = tepi ? "#9bd8ff" : "#f2f4f5";
            x.lineWidth = Math.max(0.6, (tepi ? 2.4 : 1.1) / Math.sqrt(dz));
            x.beginPath();
            x.moveTo(sebelum[0], sebelum[1]);
            x.lineTo(q[0], q[1]);
            x.stroke();
          }
          sebelum = q;
        }
      }

      tiang.forEach((m, i) => {
        const dz = m.z - kamera;
        if (dz < 0.12 || dz > 7) return;
        const sisi = i % 2 ? 1 : -1;
        const wx = belokX(m.z) + sisi * 0.6;
        const tumbuh = halus(5.6, 2.6, dz);
        const tinggi = m.n ? 0.03 + (0.07 + Math.sqrt(m.n) * 0.085) * tumbuh : 0.03;
        const [ax, ay] = ke(wx, naik(m.z), m.z);
        const [bx, by] = ke(wx, naik(m.z) + tinggi, m.z);
        x.globalAlpha = redup(dz) * (m.n ? 0.95 : 0.4);
        x.strokeStyle = m.n ? "#9bd8ff" : "#9aa3ab";
        x.lineWidth = Math.min(9, (m.n ? 5 : 2) / dz);
        x.beginPath();
        x.moveTo(ax, ay);
        x.lineTo(bx, by);
        x.stroke();
        if (!m.n) return;
        const denyut = 0.8 + 0.2 * Math.sin(waktu * 2.4 + i * 1.7);
        const a = redup(dz) * tumbuh * denyut;
        cahaya(bx, by, Math.min(120, (26 + Math.sqrt(m.n) * 7) / dz), a * 0.85);
        /* Pantulannya di permukaan jalan. */
        cahaya(ax, ay, Math.min(90, 30 / dz), a * 0.28);
      });

      for (const sisi of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const dz = 0.2 + ((k * 1.8 + waktu * 1.5 + kamera * 0.8 + (sisi > 0 ? 0.9 : 0)) % 7.2);
          const [cx, cy] = ke(belokX(kamera + dz) + sisi * 0.46, naik(kamera + dz), kamera + dz);
          cahaya(cx, cy, Math.min(60, 20 / Math.sqrt(dz)), redup(dz) * 0.95);
        }
      x.restore();
      x.globalAlpha = 1;

      const sempit = W < 760;
      for (const q of titik) {
        if (q.i < 0) continue;
        const el = label.current[q.i];
        if (!el) continue;
        const dz = q.z - kamera;
        const tampak = halus(2.5, 1.35, dz) * halus(0.3, 0.7, dz);
        const s = DIAM / Math.max(0.2, dz);
        const sisi = q.i === peristiwa.length - 1 || sempit ? 0 : q.i % 2 ? 1 : -1;
        el.style.opacity = tampak.toFixed(3);
        el.style.transform = `translate(-50%, -50%) translate(${(sisi * W * 0.23 * s).toFixed(1)}px, ${(-H * (sempit ? 0.2 : 0.13) * s).toFixed(1)}px) scale(${s.toFixed(3)})`;
      }
      const kini = Math.round(p * peristiwa.length - 0.55);
      [...(lompat.current?.children ?? [])].forEach((el, i) => el.toggleAttribute("data-kini", i === kini));
      if (judul.current) judul.current.style.opacity = String(1 - halus(0.02, 0.09, p));
      if (Math.abs(tuju - kamera) > 0.0006 || Math.abs(arah - menoleh) > 0.004 || Math.abs(laju) > 0.01 || (hidup > 0 && terlihat())) minta();
    };
    const terlihat = () => {
      const r = c.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    };
    const minta = () => {
      if (!bingkai) bingkai = requestAnimationFrame(lukis);
    };
    const lepas = saatBangun(() => terlihat() && minta());
    gambar.current = minta;
    const ubah = () => {
      ukur();
      minta();
    };
    const gerak = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      arah = (e.clientX / innerWidth - 0.5) * 2;
    };
    ubah();
    document.fonts?.ready.then(minta);
    addEventListener("resize", ubah);
    addEventListener("pointermove", gerak, { passive: true });
    return () => {
      cancelAnimationFrame(bingkai);
      gambar.current = () => {};
      lepas();
      removeEventListener("resize", ubah);
      removeEventListener("pointermove", gerak);
    };
  }, [peta, kurang, peristiwa.length]);

  useGulir(bagian, (p) => {
    posisi.current = p;
    gambar.current(p);
  });

  return (
    <section id="jejak" ref={bagian} className={`jejak ${kurang ? "jejak-diam" : ""}`} data-suasana="#0b1014" style={{ "--n": peristiwa.length } as React.CSSProperties} aria-labelledby="jejak-judul">
      <div className="jejak-layar">
        <canvas ref={kanvas} aria-hidden="true" />
        <h2 id="jejak-judul" ref={judul}>
          {t.judul}
        </h2>
        <ol>
          {peristiwa.map((p, i) => (
            <li
              key={p.id}
              ref={(el) => {
                label.current[i] = el;
              }}
            >
              <span>{p.waktu}</span>
              <h3>{p.judul}</h3>
              {p.teks ? <p>{p.teks}</p> : null}
            </li>
          ))}
        </ol>
        {kurang ? null : (
          <div ref={lompat} className="jejak-lompat" role="group" aria-label={t.lompat}>
            {peristiwa.map((p, i) => (
              <button key={p.id} type="button" aria-label={`${p.judul}, ${p.waktu}`} onClick={() => keTitik(bagian.current, jepit((i + 0.93) / peristiwa.length))}>
                <span />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
