"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as Pointer } from "react";
import type { Cakram, Rentang, Selera } from "@/lib/server/musik";
import { useAmbil } from "./ambil";
import { Ikon } from "./ikon";
import { tulisTanggal } from "./isi";
import { TEKS } from "./teks";
import { saatBangun, tenaga, useBahasa } from "./toko";

type Lagu = { title: string; artist: string; cover: string | null; preview: string | null; spotify: string; playedAt: string | null; progress: { ms: number; durationMs: number; at: string } | null };
type Putaran = { status: "playing" | "last-played" | "recorded"; track: Lagu };
const KATEGORI = ["artis", "lagu", "album", "genre", "waktu", "riwayat"] as const;
type Kategori = (typeof KATEGORI)[number];
const MASA: Rentang[] = ["weeks", "months", "lifetime"];

const menit = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

/* Posisi lagu yang sedang berputar di Spotify pemilik, berjalan terus di antara dua pembacaan. */
function Berjalan({ p }: { p: NonNullable<Lagu["progress"]> }) {
  const [ms, setMs] = useState(p.ms);
  useEffect(() => {
    const hitung = () => setMs(Math.min(p.durationMs, p.ms + Date.now() - Date.parse(p.at)));
    hitung();
    const jam = setInterval(hitung, 1000);
    return () => clearInterval(jam);
  }, [p]);
  return (
    <p className="musik-berjalan" style={{ "--p": ms / p.durationMs } as React.CSSProperties}>
      <span>{menit(ms)}</span>
      <span className="musik-garis" aria-hidden="true" />
      <span>{menit(p.durationMs)}</span>
    </p>
  );
}

function Waktu({ w }: { w: NonNullable<Selera["waktu"]> }) {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].musik;
  const lokal = bahasa === "en" ? "en-GB" : "id-ID";
  const jam = w.jam.indexOf(Math.max(...w.jam));
  /* 4 Januari 2027 hari Senin. */
  const hari = new Date(Date.UTC(2027, 0, 3 + w.hari)).toLocaleDateString(lokal, { weekday: "long", timeZone: "UTC" });
  return (
    <div className="musik-waktu">
      <p>
        <span>{t.durasi(Math.floor(w.ms / 3_600_000), Math.round(w.ms / 60_000) % 60)}</span> {t.total}
      </p>
      <dl>
        {[[w.kali, t.putaran], [w.lagu, t.judulLagu], [w.artis, t.artisBeda]].map(([n, nama]) => (
          <div key={nama}>
            <dt>{nama}</dt>
            <dd>{n.toLocaleString(lokal)}</dd>
          </div>
        ))}
      </dl>
      <p>{t.ramai(bahasa === "en" ? `${String(jam).padStart(2, "0")}:00` : `${String(jam).padStart(2, "0")}.00`, hari)}</p>
      <p className="musik-kecil">
        {t.cincin} {w.sejak ? t.sejak(tulisTanggal(w.sejak, bahasa)) : ""}
      </p>
    </div>
  );
}

/*
  Satu piringan untuk semuanya. Awalnya memuat lagu terakhir pemilik. Kalau
  pengunjung membuka daftarnya, artis, lagu, album, atau genre yang ditekan
  naik ke piringan, warnanya mengisi ruangan, dan cuplikannya bisa diputar.
  Garis di sekeliling piringan mengikuti suara, atau menjadi jam 24 jam saat
  kebiasaan mendengarnya dibuka. Piringannya bisa digeser untuk mundur atau maju.
*/
export function Musik() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].musik;
  const bagian = useRef<HTMLElement>(null);
  const piringan = useRef<HTMLDivElement>(null);
  const cincin = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const analis = useRef<{ konteks: AudioContext; simpul: AnalyserNode } | null>(null);
  const [data, setData] = useState<Putaran | null>(null);
  const [gagal, setGagal] = useState(false);
  const [main, setMain] = useState(false);
  const [galat, setGalat] = useState(false);
  const [maju, setMaju] = useState(0);
  const [tampak, setTampak] = useState(false);
  const [kategori, setKategori] = useState<Kategori | null>(null);
  const [masa, setMasa] = useState<Rentang>("weeks");
  const [pilih, setPilih] = useState<Cakram | null>(null);
  const [selera, ulangSelera] = useAmbil<Selera>(tampak || kategori ? `/api/musik?rentang=${masa}` : null);
  const sedangMain = useRef(false);
  const sudut = useRef(0);
  const dorong = useRef(0);
  const majuKini = useRef(0);
  const geser = useRef<{ id: number; a: number } | null>(null);
  const sepadan = useRef<HTMLButtonElement>(null);
  const kepala = useRef<HTMLButtonElement>(null);

  const ambil = useCallback(() => {
    fetch("/api/now-playing", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json: Putaran) => {
        /* Lagu tidak diganti di tengah cuplikan yang sedang didengar pengunjung. */
        if (!sedangMain.current) setData(json);
        setGagal(false);
      })
      .catch(() => setGagal(true));
  }, []);

  useEffect(() => {
    ambil();
    let jam = 0;
    const lihat = new IntersectionObserver(([e]) => {
      clearInterval(jam);
      setTampak(e.isIntersecting);
      if (e.isIntersecting) {
        ambil();
        jam = window.setInterval(ambil, 10_000);
      } else audio.current?.pause();
    });
    if (bagian.current) lihat.observe(bagian.current);
    return () => {
      clearInterval(jam);
      lihat.disconnect();
    };
  }, [ambil]);

  const lagu = data?.track;
  const isi = selera.kind === "siap" ? selera.data : null;
  /* Yang sedang ada di piringan. */
  const cakram: Cakram | null =
    pilih ?? (lagu ? { id: `${lagu.title}${lagu.artist}`, nama: lagu.title, ket: lagu.artist, kali: null, gambar: lagu.cover ? [lagu.cover] : [], kecil: lagu.cover, tautan: lagu.spotify, preview: lagu.preview } : null);
  const langsung = data?.status === "playing" && !pilih;
  const jamDengar = kategori === "waktu" ? isi?.waktu?.jam : undefined;

  useEffect(() => {
    sedangMain.current = main;
    if (!tampak) return;
    const kurang = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = cincin.current;
    const x = c?.getContext("2d");
    const frekuensi = new Uint8Array(analis.current?.simpul.frequencyBinCount ?? 0);
    const tinggi = new Float32Array(120);
    const puncak = Math.max(1, ...(jamDengar ?? []));
    if (c) c.width = c.height = c.clientWidth * Math.min(devicePixelRatio || 1, 2);
    let bingkai = 0;
    let lalu = 0;
    const jalan = (kini: number) => {
      bingkai = 0;
      const dt = Math.min(0.05, (kini - lalu) / 1000 || 0.016);
      lalu = kini;
      if (!geser.current && !kurang) sudut.current += dt * ((main ? 200 : langsung ? 46 * tenaga() : 0) + dorong.current);
      dorong.current *= Math.exp(-dt * 2.4);
      piringan.current?.style.setProperty("--sudut", `${sudut.current}deg`);
      let bergerak = 0;
      if (c && x) {
        const R = c.width / 2;
        x.clearRect(0, 0, c.width, c.height);
        x.lineCap = "round";
        if (main) analis.current?.simpul.getByteFrequencyData(frekuensi);
        for (let i = 0; i < 120; i++) {
          const k = i < 60 ? i : 119 - i;
          let tuju = 0;
          if (jamDengar) tuju = i % 5 === 0 ? 0.12 + 0.88 * (jamDengar[i / 5] / puncak) : 0;
          else if (main && !kurang) tuju = ((frekuensi[1 + Math.floor(k * 0.7)] ?? 0) / 255) ** 1.6;
          const beda = tuju - tinggi[i];
          tinggi[i] = kurang ? tuju : tinggi[i] + beda * 0.24;
          bergerak = Math.max(bergerak, Math.abs(beda));
          if (tinggi[i] < 0.004) continue;
          /* Jam 0 di atas, berputar searah jarum jam. Spektrum mulai dari bawah. */
          const a = (i / 120) * Math.PI * 2 + (jamDengar ? -Math.PI / 2 : Math.PI / 2);
          const dari = R * 0.845;
          const ke = dari + R * (0.008 + tinggi[i] * 0.142);
          const kosong = jamDengar && !jamDengar[i / 5];
          x.strokeStyle = kosong ? "rgb(242 244 245 / .32)" : "#9bd8ff";
          x.lineWidth = R * (jamDengar ? 0.03 : 0.011);
          x.beginPath();
          x.moveTo(R + Math.cos(a) * dari, R + Math.sin(a) * dari);
          x.lineTo(R + Math.cos(a) * ke, R + Math.sin(a) * ke);
          x.stroke();
        }
        if (majuKini.current > 0 && !jamDengar) {
          x.strokeStyle = "#f2f4f5";
          x.lineWidth = R * 0.012;
          x.beginPath();
          x.arc(R, R, R * 0.822, -Math.PI / 2, -Math.PI / 2 + majuKini.current * Math.PI * 2);
          x.stroke();
        }
      }
      if (main || dorong.current > 2 || bergerak > 0.004 || (langsung && !kurang && tenaga() > 0)) minta();
    };
    const minta = () => {
      if (!bingkai) bingkai = requestAnimationFrame(jalan);
    };
    minta();
    const lepas = saatBangun(minta);
    return () => {
      cancelAnimationFrame(bingkai);
      lepas();
    };
  }, [main, langsung, tampak, jamDengar, cakram?.id]);

  const tekan = async () => {
    const el = audio.current;
    if (!el) return;
    if (!el.paused) return el.pause();
    setGalat(false);
    try {
      if (!analis.current) {
        const konteks = new AudioContext();
        const simpul = konteks.createAnalyser();
        simpul.fftSize = 128;
        konteks.createMediaElementSource(el).connect(simpul).connect(konteks.destination);
        analis.current = { konteks, simpul };
      }
      await analis.current.konteks.resume();
      await el.play();
    } catch (error) {
      /* Lagu diganti sebelum sempat mulai bukan kegagalan. */
      if ((error as Error).name !== "AbortError") setGalat(true);
    }
  };

  /* Lagu yang dipilih langsung diputar begitu cuplikannya terpasang. */
  const putarNanti = useRef(false);
  useEffect(() => {
    if (!putarNanti.current) return;
    putarNanti.current = false;
    void tekan();
  }, [pilih]);

  const naikkan = (baru: Cakram | null) => {
    putarNanti.current = Boolean(baru?.preview);
    audio.current?.pause();
    dorong.current = 620;
    majuKini.current = 0;
    setMaju(0);
    setGalat(false);
    setPilih(baru);
  };
  const buka = () => {
    setKategori("artis");
    requestAnimationFrame(() => kepala.current?.focus({ preventScroll: true }));
  };
  const tutup = () => {
    if (pilih) naikkan(null);
    setKategori(null);
    requestAnimationFrame(() => sepadan.current?.focus({ preventScroll: true }));
  };

  const hadap = (e: Pointer) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const lepas = () => (geser.current = null);

  const aksi = cakram ? (
    <div className="musik-aksi">
      {cakram.preview ? (
        <button type="button" className="tombol tombol-isi musik-putar" onClick={tekan} style={{ "--maju": maju } as React.CSSProperties}>
          <Ikon nama={main ? "henti" : "putar"} />
          {main ? t.henti : t.putar}
        </button>
      ) : null}
      {cakram.tautan ? (
        <a className="tombol" href={cakram.tautan} target="_blank" rel="noreferrer">
          {t.spotify}
        </a>
      ) : null}
    </div>
  ) : null;

  const daftar = kategori && kategori !== "waktu" ? isi?.[kategori] : undefined;
  const kapan = (iso: string) => new Date(iso).toLocaleString(bahasa === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar" });

  return (
    <section id="musik" ref={bagian} className="musik" data-suasana="#121416" data-main={main || undefined} data-rinci={kategori ? "" : undefined} aria-labelledby="musik-judul">
      <div className="musik-warna" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cakram?.gambar[0] ? <img key={cakram.gambar[0]} src={cakram.gambar[0]} alt="" width={600} height={600} /> : null}
      </div>
      <div className="musik-meja" aria-hidden="true">
        <canvas ref={cincin} />
        <div
          ref={piringan}
          className="musik-piringan"
          onPointerDown={(e) => {
            if (!cakram?.preview) return;
            geser.current = { id: e.pointerId, a: hadap(e) };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (geser.current?.id !== e.pointerId) return;
            const a = hadap(e);
            const beda = ((a - geser.current.a + 540) % 360) - 180;
            geser.current.a = a;
            sudut.current += beda;
            piringan.current?.style.setProperty("--sudut", `${sudut.current}deg`);
            const el = audio.current;
            if (el?.duration) el.currentTime = Math.min(el.duration - 0.05, Math.max(0, el.currentTime + (beda / 360) * 1.8));
          }}
          onPointerUp={lepas}
          onPointerCancel={lepas}
        >
          {cakram?.gambar.length ? (
            <div className="musik-label">
              <div key={cakram.id} data-n={cakram.gambar.length}>
                {cakram.gambar.map((g) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={g} src={g} alt="" width={600} height={600} draggable={false} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {kategori ? (
        <div className="musik-isi musik-rinci">
          <div className="musik-atas">
            <button ref={kepala} type="button" className="musik-bulat" aria-label={t.kembali} title={t.kembali} onClick={tutup}>
              <Ikon nama="kembali" />
            </button>
            <div key={cakram?.id} className="musik-pilihan" aria-live="polite">
              <h2 id="musik-judul">{cakram?.nama}</h2>
              <p>
                {cakram?.ket}
                {cakram?.kali ? `${cakram.ket ? ". " : ""}${t.kali(cakram.kali)}` : ""}
              </p>
            </div>
          </div>
          {aksi}
          <div className="musik-kendali">
            <div className="musik-tab" role="group" aria-label={t.pilih}>
              {KATEGORI.map((k) => (
                <button key={k} type="button" aria-pressed={k === kategori} onClick={() => {
                  /* Artis atau genre tidak punya hubungan dengan jam dengar, jadi piringan kembali ke lagu terakhir. */
                  if (k === "waktu" && pilih && !pilih.preview) naikkan(null);
                  setKategori(k);
                }}>
                  {t.kategori[k]}
                </button>
              ))}
            </div>
            {kategori === "riwayat" ? null : (
              <div className="musik-masa" role="group" aria-label={t.rentang}>
                {MASA.map((m) => (
                  <button key={m} type="button" aria-pressed={m === masa} onClick={() => setMasa(m)}>
                    {t.masa[m]}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="musik-rak" aria-busy={selera.kind === "memuat"}>
            {selera.kind === "memuat" ? <p role="status">{t.memuatSelera}</p> : null}
            {selera.kind === "gagal" ? (
              <p role="alert">
                {t.gagalSelera}{" "}
                <button type="button" className="teks-tombol" onClick={ulangSelera}>
                  {t.ulang}
                </button>
              </p>
            ) : null}
            {isi && kategori === "waktu" ? isi.waktu ? <Waktu w={isi.waktu} /> : <p>{t.kosong}</p> : null}
            {daftar && !daftar.length ? <p>{t.kosong}</p> : null}
            {daftar?.length ? (
              <ol key={`${kategori}${masa}`} data-jenis={kategori}>
                {daftar.map((x, i) => (
                  <li key={x.id} style={{ "--i": i } as React.CSSProperties}>
                    <button type="button" aria-pressed={pilih?.id === x.id} onClick={() => naikkan(pilih?.id === x.id ? null : x)}>
                      {x.kecil ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={x.kecil} alt="" width={120} height={120} loading="lazy" />
                      ) : null}
                      <span>
                        <span>{x.nama}</span>
                        {kategori === "lagu" || kategori === "riwayat" ? <span>{x.pada ? `${x.ket}, ${kapan(x.pada)}` : x.ket}</span> : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="musik-isi" aria-busy={!data && !gagal}>
          <h2 id="musik-judul">{data ? t[data.status] : gagal ? t.gagal : t.memuat}</h2>
          {!data && gagal ? (
            <button type="button" className="tombol" onClick={ambil}>
              {t.ulang}
            </button>
          ) : null}
          {lagu ? (
            <>
              <p className="musik-lagu">{lagu.title}</p>
              <p>{lagu.artist}</p>
              {langsung && lagu.progress ? <Berjalan p={lagu.progress} /> : null}
              {aksi}
            </>
          ) : null}
          {isi?.artis.length ? (
            <button ref={sepadan} type="button" className="musik-buka" onClick={buka}>
              <span aria-hidden="true">
                {isi.artis.slice(0, 4).map((a) =>
                  // eslint-disable-next-line @next/next/no-img-element
                  a.kecil ? <img key={a.id} src={a.kecil} alt="" width={48} height={48} /> : null
                )}
              </span>
              {t.selera}
            </button>
          ) : null}
        </div>
      )}
      <p className="musik-catatan" role="status">
        {galat ? t.galat : ""}
      </p>
      {/* Satu elemen audio untuk semua cuplikan, supaya sambungan ke analisis suaranya tidak putus. */}
      <audio
        ref={audio}
        src={cakram?.preview ?? undefined}
        crossOrigin="anonymous"
        preload="none"
        onPlay={() => setMain(true)}
        onPause={() => setMain(false)}
        onEnded={() => {
          setMain(false);
          setMaju(0);
          majuKini.current = 0;
        }}
        onTimeUpdate={(e) => {
          majuKini.current = e.currentTarget.currentTime / (e.currentTarget.duration || 30);
          setMaju(majuKini.current);
        }}
      />
    </section>
  );
}
