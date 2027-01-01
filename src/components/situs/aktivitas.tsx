"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as Pointer, type RefObject } from "react";
import type { Hari, IsiHari } from "@/lib/server/github";
import { useAmbil } from "./ambil";
import { tulisTanggal, useIsi } from "./isi";
import { TEKS } from "./teks";
import { saatBangun, tenaga, useBahasa, useKurangGerak } from "./toko";

type Waktu = { data: { languages: { name: string; percent: number }[]; total: string | null } };
const keInggris = (s: string) => s.replace("jam", "h").replace("menit", "min");

/*
  Latar seluruh bagian ini adalah satu bidang titik, dan setahun kontribusi
  menyala di dalamnya: makin banyak yang dikerjakan hari itu, makin besar dan
  terang titiknya. Bidangnya melewati batas bagian supaya tidak terlihat
  sebagai tempelan.
*/
function Langit({ petak, hari, kolom, pilih, puncak, tampak }: { petak: RefObject<HTMLDivElement | null>; hari: Hari[]; kolom: number; pilih: number; puncak: number; tampak: boolean }) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const kurang = useKurangGerak();
  const pilihan = useRef(pilih);
  const riak = useRef(-9);
  const minta = useRef<() => void>(() => {});

  useEffect(() => {
    if (pilihan.current !== pilih) riak.current = performance.now();
    pilihan.current = pilih;
    minta.current();
  }, [pilih]);

  useEffect(() => {
    const c = kanvas.current;
    const x = c?.getContext("2d");
    const el = petak.current;
    if (!c || !x || !el || !hari.length) return;
    const rel = el.closest(".kode-rel")!;
    const pr = Math.min(devicePixelRatio || 1, 2);
    const pijar = document.createElement("canvas");
    pijar.width = pijar.height = 128;
    const p = pijar.getContext("2d")!;
    const warna = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, a] of [[0, 0.9], [0.16, 0.5], [0.42, 0.14], [1, 0]]) warna.addColorStop(r, `rgb(155 216 255 / ${a})`);
    p.fillStyle = warna;
    p.fillRect(0, 0, 128, 128);

    let W = 0;
    let H = 0;
    let bingkai = 0;
    let waktu = 0;
    let lalu = 0;
    let mulai = 0;
    let mx = -9999;
    let my = -9999;
    let dekat = 0;
    let sasaran = 0;
    const ukur = () => {
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = W * pr;
      c.height = H * pr;
    };
    const terlihat = () => {
      const r = c.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    };

    const lukis = (saat: number) => {
      bingkai = 0;
      const dt = Math.min(0.05, (saat - lalu) / 1000 || 0.016);
      lalu = saat;
      const hidup = kurang ? 0 : tenaga();
      waktu += dt * hidup;
      dekat += (sasaran - dekat) * Math.min(1, dt * 6);
      if (tampak && !mulai) mulai = saat;
      const lahir = kurang ? 9 : mulai ? (saat - mulai) / 1000 : 0;

      const k = c.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const s = r.width / kolom;
      const x0 = r.left - k.left + s / 2;
      const y0 = r.top - k.top + s / 2;
      const kx = mx - k.left;
      const ky = my - k.top;
      const jangkau = s * 6.5;

      x.setTransform(pr, 0, 0, pr, 0, 0);
      x.clearRect(0, 0, W, H);

      /* Bidang titik yang belum menyala, memudar ke atas dan ke bawah. */
      x.fillStyle = "#9aa3ab";
      const dariK = Math.ceil(-x0 / s);
      const dariB = Math.ceil(-y0 / s);
      for (let b = dariB; y0 + b * s < H; b++) {
        const jauh = b < 0 ? -b : b > 6 ? b - 6 : 0;
        const y = y0 + b * s;
        const tepi = Math.min(1, y / 160, (H - y) / 160);
        const pudar = 0.3 * Math.exp(-jauh / (b > 6 ? 4 : 8)) * Math.max(0, tepi);
        if (pudar < 0.012) continue;
        for (let i = dariK; x0 + i * s < W; i++) {
          const px = x0 + i * s;
          const d = dekat ? Math.hypot(px - kx, y - ky) : 9999;
          const terang = d < jangkau ? (1 - d / jangkau) ** 2 * dekat * 0.5 : 0;
          x.globalAlpha = pudar + terang;
          const u = Math.max(1, s * 0.075) * (1 + terang * 1.6);
          x.fillRect(px - u, y - u, u * 2, u * 2);
        }
      }

      const pil = pilihan.current;
      const usia = (saat - riak.current) / 1000;
      const pk = Math.floor(pil / 7);
      const pb = pil % 7;
      x.globalCompositeOperation = "lighter";
      hari.forEach((h, i) => {
        if (!h.jumlah) return;
        const kol = Math.floor(i / 7);
        const bar = i % 7;
        const muncul = Math.min(1, Math.max(0, (lahir - kol * 0.016) * 2.4));
        if (!muncul) return;
        const px = x0 + kol * s;
        const y = y0 + bar * s;
        if (px < -s * 3 || px > W + s * 3) return;
        const besar = Math.sqrt(h.jumlah / puncak);
        /* Satu gelombang cahaya melintas dari Januari ke Desember, lalu tiap titik bernapas sendiri. */
        const lintas = Math.exp(-(((kol + bar * 0.6 - ((waktu * 17) % (kolom + 24)) + 12) / 4.2) ** 2));
        const napas = 0.5 + 0.5 * Math.sin(waktu * 2.1 + i * 2.4);
        const d = Math.hypot(px - kx, y - ky);
        const sentuh = d < jangkau * 1.4 ? (1 - d / (jangkau * 1.4)) * dekat : 0;
        const jarak = Math.hypot(kol - pk, bar - pb);
        const gema = usia < 1.4 && !kurang ? Math.exp(-(((jarak - usia * 19) / 1.8) ** 2)) * (1 - usia / 1.4) : 0;
        const nyala = 0.42 + besar * 0.3 + napas * 0.16 + lintas * 0.6 + sentuh * 0.7 + gema * 0.9;
        const R = s * (1.05 + besar * 1.75) * (0.82 + nyala * 0.4) * muncul;
        x.globalAlpha = Math.min(1, nyala * 0.72) * muncul;
        x.drawImage(pijar, px - R, y - R, R * 2, R * 2);
      });
      x.globalCompositeOperation = "source-over";
      hari.forEach((h, i) => {
        if (!h.jumlah) return;
        const kol = Math.floor(i / 7);
        const muncul = Math.min(1, Math.max(0, (lahir - kol * 0.016) * 2.4));
        if (!muncul) return;
        x.globalAlpha = 1;
        x.fillStyle = i === pil ? "#f2f4f5" : "#9bd8ff";
        x.beginPath();
        x.arc(x0 + kol * s, y0 + (i % 7) * s, s * (0.17 + 0.27 * Math.sqrt(h.jumlah / puncak)) * muncul, 0, 7);
        x.fill();
      });

      if (pil >= 0 && lahir > 0) {
        const px = x0 + pk * s;
        const y = y0 + pb * s;
        x.globalAlpha = 1;
        x.strokeStyle = "#f2f4f5";
        x.lineWidth = 2;
        x.beginPath();
        x.arc(px, y, s * 0.62, 0, 7);
        x.stroke();
        /* Garis cahaya dari hari yang dipilih ke keterangannya. */
        const j = c.parentElement?.querySelector(".kode-tanggal h3")?.getBoundingClientRect();
        if (j && px > 0 && px < W) {
          const tx = j.left - k.left + j.width / 2;
          const ty = j.top - k.top - 8;
          const garis = x.createLinearGradient(0, y, 0, ty);
          garis.addColorStop(0, "rgb(242 244 245 / .75)");
          garis.addColorStop(1, "rgb(155 216 255 / .12)");
          x.strokeStyle = garis;
          x.lineWidth = 1.4;
          x.beginPath();
          x.moveTo(px, y + s * 0.62);
          x.bezierCurveTo(px, y + (ty - y) * 0.62, tx, y + (ty - y) * 0.42, tx, ty);
          x.stroke();
        }
      }
      x.globalAlpha = 1;
      if (!kurang && terlihat() && (hidup > 0 || Math.abs(sasaran - dekat) > 0.01 || usia < 1.4 || (mulai && lahir < 2))) ajukan();
    };
    const ajukan = () => {
      if (!bingkai) bingkai = requestAnimationFrame(lukis);
    };
    minta.current = ajukan;
    const gerak = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mx = e.clientX;
      my = e.clientY;
      sasaran = 1;
    };
    const pergi = () => (sasaran = 0);
    const ubah = () => {
      ukur();
      ajukan();
    };
    const ukuran = new ResizeObserver(ubah);
    ukuran.observe(c);
    const lepas = saatBangun(() => terlihat() && ajukan());
    rel.addEventListener("scroll", ajukan, { passive: true });
    addEventListener("pointermove", gerak, { passive: true });
    document.documentElement.addEventListener("pointerleave", pergi);
    return () => {
      cancelAnimationFrame(bingkai);
      ukuran.disconnect();
      lepas();
      minta.current = () => {};
      rel.removeEventListener("scroll", ajukan);
      removeEventListener("pointermove", gerak);
      document.documentElement.removeEventListener("pointerleave", pergi);
    };
  }, [petak, hari, kolom, puncak, tampak, kurang]);

  return <canvas ref={kanvas} className="kode-kanvas" aria-hidden="true" />;
}

/* Hari yang dipilih menampilkan repo dan pesan commit aslinya. */
export function Kode() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].kode;
  const { github } = useIsi().isi.kontak;
  const [data, ulang] = useAmbil<{ hari: Hari[] }>("/api/aktivitas");
  const [waktu] = useAmbil<Waktu>("/api/wakatime");
  const [tanggal, setTanggal] = useState<string | null>(null);
  const [tampak, setTampak] = useState(false);
  const rel = useRef<HTMLDivElement>(null);
  const petak = useRef<HTMLDivElement>(null);

  const hari = useMemo(() => (data.kind === "siap" ? data.data.hari : []), [data]);
  const aktif = useMemo(() => hari.filter((h) => h.jumlah), [hari]);
  const pilih = tanggal ?? aktif.at(-1)?.tanggal ?? null;
  const [isi, ulangIsi] = useAmbil<Hari & IsiHari>(tampak && pilih ? `/api/aktivitas?tanggal=${pilih}` : null);
  const total = aktif.reduce((n, h) => n + h.jumlah, 0);
  const puncak = Math.max(1, ...aktif.map((h) => h.jumlah));
  const kolom = Math.ceil(hari.length / 7);

  useEffect(() => {
    const el = rel.current;
    if (!el || !hari.length) return;
    el.scrollLeft = el.scrollWidth;
    const lihat = new IntersectionObserver(([e]) => e.isIntersecting && setTampak(true), { threshold: 0.3 });
    lihat.observe(el);
    return () => lihat.disconnect();
  }, [hari]);

  const pindah = (arah: number, hanyaAktif = false) => {
    const daftar = hanyaAktif ? aktif : hari;
    const i = daftar.findIndex((h) => h.tanggal === pilih);
    const baru = daftar[Math.min(daftar.length - 1, Math.max(0, i + arah))];
    if (!baru) return;
    setTanggal(baru.tanggal);
    const el = rel.current;
    const k = Math.floor(hari.indexOf(baru) / 7) / kolom;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: k * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  };
  const papan = (e: KeyboardEvent) => {
    const arah = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!arah) return;
    e.preventDefault();
    pindah(arah);
  };
  const tunjuk = (e: Pointer) => {
    const petak = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - petak.left) / petak.width) * kolom);
    const y = Math.floor(((e.clientY - petak.top) / petak.height) * 7);
    const h = hari[x * 7 + y];
    if (h) setTanggal(h.tanggal);
  };

  const bulan = hari.flatMap((h, i) => (i % 7 === 0 && Number(h.tanggal.slice(8)) <= 7 ? [{ k: i / 7, nama: new Date(h.tanggal).toLocaleDateString(bahasa === "en" ? "en-GB" : "id-ID", { month: "short", timeZone: "UTC" }) }] : []));
  const d = isi.kind === "siap" ? isi.data : null;
  const bahasaKode = waktu.kind === "siap" ? waktu.data.data.languages.slice(0, 4) : [];

  return (
    <section id="kode" className="kode" data-suasana="#17191c" aria-labelledby="kode-judul">
      <Langit petak={petak} hari={hari} kolom={kolom} pilih={hari.findIndex((h) => h.tanggal === pilih)} puncak={puncak} tampak={tampak} />
      <div className="kode-kepala">
        <h2 id="kode-judul">{t.judul}</h2>
        {total ? <p>{t.jumlah(total, aktif.length)}</p> : null}
      </div>

      {data.kind === "memuat" ? <p role="status">{t.memuat}</p> : null}
      {data.kind === "gagal" ? (
        <p role="alert">
          {t.gagal}{" "}
          <button type="button" className="teks-tombol" onClick={ulang}>
            {t.ulang}
          </button>
        </p>
      ) : null}
      {hari.length ? (
        <>
          <div ref={rel} className="kode-rel">
            <div className="kode-langit" style={{ "--k": kolom } as React.CSSProperties}>
              <div className="kode-bulan" aria-hidden="true">
                {bulan.map((b) => (
                  <span key={b.k} style={{ gridColumn: b.k + 1 }}>
                    {b.nama}
                  </span>
                ))}
              </div>
              <div
                className="kode-titik"
                role="slider"
                tabIndex={0}
                aria-label={t.peta}
                aria-valuemin={0}
                aria-valuemax={hari.length - 1}
                aria-valuenow={hari.findIndex((h) => h.tanggal === pilih)}
                aria-valuetext={pilih ? `${tulisTanggal(pilih, bahasa)}, ${t.kontribusi(hari.find((h) => h.tanggal === pilih)?.jumlah ?? 0)}` : undefined}
                ref={petak}
                onKeyDown={papan}
                onClick={(e) => tunjuk(e as unknown as Pointer)}
              />
            </div>
          </div>

          <div className="kode-bawah">
            <div className="kode-hari" aria-live="polite" aria-busy={isi.kind === "memuat"}>
              <div className="kode-tanggal">
                <button type="button" aria-label={t.sebelum} disabled={pilih === aktif[0]?.tanggal} onClick={() => pindah(-1, true)}>
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                    <path fill="none" stroke="currentColor" strokeWidth="2.4" d="M15 4l-8 8 8 8" />
                  </svg>
                </button>
                <h3>{pilih ? tulisTanggal(pilih, bahasa) : ""}</h3>
                <button type="button" aria-label={t.sesudah} disabled={pilih === aktif.at(-1)?.tanggal} onClick={() => pindah(1, true)}>
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                    <path fill="none" stroke="currentColor" strokeWidth="2.4" d="M9 4l8 8-8 8" />
                  </svg>
                </button>
              </div>
              {isi.kind === "memuat" ? <p>{t.memuatHari}</p> : null}
              {isi.kind === "gagal" ? (
                <p role="alert">
                  {t.gagalHari}{" "}
                  <button type="button" className="teks-tombol" onClick={ulangIsi}>
                    {t.ulang}
                  </button>
                </p>
              ) : null}
              {d ? (
                d.jumlah ? (
                  <ul>
                    {d.repo.map((r) => (
                      <li key={r.nama}>
                        <a href={r.url} target="_blank" rel="noreferrer">
                          {r.nama}
                        </a>
                        <span>{t.commit(r.jumlah)}</span>
                        {r.commit.slice(0, 3).map((c) => (
                          <p key={c.url}>{c.pesan}</p>
                        ))}
                      </li>
                    ))}
                    {d.repoBaru.length ? <li>{t.repoBaru(d.repoBaru.map((r) => r.nama).join(", "))}</li> : null}
                    {d.privat ? <li>{t.privat(d.privat)}</li> : null}
                    {!d.repo.length && !d.repoBaru.length && !d.privat ? <li>{t.lain}</li> : null}
                  </ul>
                ) : (
                  <p>{t.kosong}</p>
                )
              ) : null}
            </div>
            {bahasaKode.length ? (
              <div className="kode-minggu">
                <h3>{waktu.kind === "siap" && waktu.data.data.total ? t.total(bahasa === "en" ? keInggris(waktu.data.data.total) : waktu.data.data.total) : t.tujuhHari}</h3>
                <ul>
                  {bahasaKode.map((b) => (
                    <li key={b.name} style={{ "--p": b.percent / Math.max(1, bahasaKode[0].percent) } as React.CSSProperties}>
                      <span>{b.name}</span>
                      <span>{Math.round(b.percent)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
      {github ? (
        <a className="tombol kode-github" href={github} target="_blank" rel="noreferrer">
          {t.semua}
        </a>
      ) : null}
    </section>
  );
}
