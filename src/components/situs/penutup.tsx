"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Ikon, type NamaIkon } from "./ikon";
import { useIsi, waLink } from "./isi";
import { JawabanAi, useTanya } from "./jawab";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

/*
  Dinding pertanyaan. Baris-barisnya bergeser berlawanan arah saat digulir dan
  setiap pertanyaan bisa ditekan. Saat ada yang bertanya, dindingnya terbelah
  dan jawabannya muncul di celahnya.
*/
export function Tanya() {
  const t = TEKS[useBahasa()].tanya;
  const { jawab, kirim } = useTanya();
  const [tulis, setTulis] = useState("");
  const tengah = useRef<HTMLDivElement>(null);
  const menunggu = jawab.kind === "tunggu";

  const tanyakan = async (soal: string) => {
    if (menunggu || !soal.trim()) return;
    setTulis(soal);
    tengah.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    if (await kirim(soal)) setTulis("");
  };

  const baris = (dari: number, arah: number) => (
    <ul className="tanya-baris" style={{ "--arah": arah } as React.CSSProperties}>
      {t.dinding.slice(dari, dari + 4).map((soal) => (
        <li key={soal}>
          <button type="button" disabled={menunggu} data-pilih={(jawab.kind !== "diam" && jawab.tanya === soal) || undefined} onFocus={(e) => e.currentTarget.matches(":focus-visible") && e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" })} onClick={() => void tanyakan(soal)}>
            {soal}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section id="tanya" className="tanya" data-suasana="#16303f" data-terbuka={jawab.kind !== "diam" || undefined} aria-labelledby="tanya-judul">
      <div className="tanya-dinding">
        {baris(0, -1)}
        {baris(4, 1)}
      </div>
      <div ref={tengah} className="tanya-tengah">
        <h2 id="tanya-judul">
          <label htmlFor="soal">{t.judul}</label>
        </h2>
        <form
          data-tunggu={menunggu || undefined}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void tanyakan(tulis);
          }}
        >
          <input id="soal" value={tulis} maxLength={500} autoComplete="off" placeholder={t.tulis} onChange={(e) => setTulis(e.target.value)} />
          <button type="submit" className="tombol tombol-isi" disabled={menunggu || !tulis.trim()}>
            {t.kirim}
          </button>
        </form>
        {jawab.kind === "diam" ? null : <p className="tanya-soal">{jawab.tanya}</p>}
        <JawabanAi jawab={jawab} />
        <p className="tanya-catatan">{t.catatan}</p>
      </div>
      <div className="tanya-dinding">
        {baris(8, -1)}
        {baris(12, 1)}
      </div>
    </section>
  );
}

/* Tautan utama dan tombol salin dalam satu bidang. Warnanya menyebar dari lingkaran ikon saat disorot. */
function Jalur({ ikon, label, teks, href, salin }: { ikon: NamaIkon; label: string; teks: string; href: string; salin: string }) {
  const t = TEKS[useBahasa()].kontak;
  const [hasil, setHasil] = useState<"" | "ya" | "gagal">("");
  useEffect(() => {
    if (!hasil) return;
    const jam = setTimeout(() => setHasil(""), 2400);
    return () => clearTimeout(jam);
  }, [hasil]);
  return (
    <div className="jalur" data-hasil={hasil || undefined}>
      <a href={href} target={href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
        <span className="jalur-ikon">
          <Ikon nama={ikon} ukuran={24} />
        </span>
        <span className="jalur-teks">
          <span>{label}</span>
          <span>{hasil === "ya" ? t.tersalin : hasil === "gagal" ? t.gagalSalin : teks}</span>
        </span>
      </a>
      <button
        type="button"
        aria-label={salin}
        title={salin}
        onClick={() =>
          navigator.clipboard.writeText(teks).then(
            () => setHasil("ya"),
            () => setHasil("gagal")
          )
        }
      >
        <Ikon nama={hasil === "ya" ? "centang" : "salin"} ukuran={20} />
      </button>
      <span role="status" className="sr-only">
        {hasil === "ya" ? t.tersalin : hasil === "gagal" ? t.gagalSalin : ""}
      </span>
    </div>
  );
}

/* Jam di Mataram dalam pecahan, 0 sampai 24. null sebelum halaman hidup di peramban. */
function useJam() {
  const [jam, setJam] = useState<number | null>(null);
  useEffect(() => {
    const hitung = () => {
      const d = new Date(Date.now() + 8 * 3600_000);
      setJam(d.getUTCHours() + d.getUTCMinutes() / 60);
    };
    hitung();
    const id = setInterval(hitung, 10_000);
    return () => clearInterval(id);
  }, []);
  return jam;
}

const SOSIAL = [["GitHub", "github"], ["LinkedIn", "linkedin"], ["Instagram", "instagram"], ["TikTok", "tiktok"], ["Facebook", "facebook"]] as const;

/*
  Penutup berupa langit Mataram pada jam pengunjung membukanya: terang di
  siang hari, gelap di malam hari.
*/
export function Kontak() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].kontak;
  const { kontak } = useIsi().isi;
  const jam = useJam();
  const siang = jam !== null && jam >= 6 && jam < 18;
  const senja = jam !== null && ((jam >= 5 && jam < 6.5) || (jam >= 17.5 && jam < 19));
  const pukul = jam === null ? "--.--" : `${String(Math.floor(jam)).padStart(2, "0")}.${String(Math.round((jam % 1) * 60) % 60).padStart(2, "0")}`;
  return (
    <footer id="kontak" className="kontak" data-suasana="#12191e" data-langit={senja ? "senja" : siang ? "siang" : "malam"} aria-labelledby="kontak-judul">
      <div className="kontak-langit" aria-hidden="true" />
      <div className="kontak-isi">
        <h2 id="kontak-judul">{t.judul}</h2>
        <div className="kontak-jalur">
          <Jalur ikon="whatsapp" label={t.chat} teks={kontak.telepon} href={waLink(kontak.telepon)} salin={t.telepon} />
          <Jalur ikon="email" label={t.surat} teks={kontak.email} href={`mailto:${kontak.email}`} salin={t.email} />
        </div>
        <ul className="kontak-sosial">
          {SOSIAL.filter(([, k]) => kontak[k]).map(([nama, k]) => (
            <li key={k}>
              <a href={kontak[k]} target="_blank" rel="noreferrer" aria-label={nama} title={nama}>
                <Ikon nama={k} ukuran={26} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="kontak-bawah">
        <p>
          {t.kini} {pukul} WITA
        </p>
        <a href="#awal" className="kontak-naik" aria-label={t.atas} title={t.atas}>
          <Ikon nama="naik" />
        </a>
      </div>
    </footer>
  );
}
