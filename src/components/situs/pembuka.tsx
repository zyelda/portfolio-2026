"use client";

import { useEffect, useState } from "react";
import { baca, useIsi } from "./isi";
import { Kartu } from "./kartu";
import { isyarat } from "./latar";
import { TEKS } from "./teks";
import { gantiBahasa, useBahasa } from "./toko";

export function Lewati() {
  return (
    <a className="lewati" href="#kenal">
      {TEKS[useBahasa()].lewati}
    </a>
  );
}

/*
  Tombol unduh. Isinya menyebar dari titik kursor masuk, partikel di latar
  berkerumun di sekelilingnya, dan panahnya jatuh ke baki saat ditekan.
*/
function Unduh({ href, utama, children }: { href: string; utama?: boolean; children: string }) {
  const t = TEKS[useBahasa()].awal;
  const [mulai, setMulai] = useState(false);
  useEffect(() => {
    if (!mulai) return;
    const jam = setTimeout(() => setMulai(false), 2600);
    return () => clearTimeout(jam);
  }, [mulai]);
  useEffect(() => () => void (isyarat.tarik = null), []);
  const tengah = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  return (
    <a
      className={`tombol unduh ${utama ? "tombol-isi" : ""}`}
      href={href}
      download
      data-mulai={mulai || undefined}
      onPointerEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
        if (e.pointerType !== "touch") isyarat.tarik = tengah(e.currentTarget);
      }}
      onPointerLeave={() => (isyarat.tarik = null)}
      onClick={(e) => {
        isyarat.letup = { ...tengah(e.currentTarget), t: performance.now() };
        setMulai(true);
      }}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path className="unduh-panah" d="M12 3v11M7 9.5l5 5 5-5" />
        <path d="M3.5 15v5.5h17V15" />
      </svg>
      <span className="unduh-teks">
        <span>{children}</span>
        <span role="status">{mulai ? t.mulai : ""}</span>
      </span>
    </a>
  );
}

export function Awal() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].awal;
  const { profil, kontak } = useIsi().isi;
  const cv = (bahasa === "en" && kontak.cvEn) || kontak.cvId;
  const portofolio = (bahasa === "en" && kontak.portofolioEn) || kontak.portofolioId;
  return (
    <section id="awal" className="awal" data-suasana="#17191c">
      <div className="awal-isi">
        <h1>
          <span>{baca(profil.sapa, bahasa)}</span> <span>{baca(profil.kalimat, bahasa)}</span>
        </h1>
        <div className="awal-aksi">
          {cv ? (
            <Unduh href={cv} utama>
              {t.cv}
            </Unduh>
          ) : null}
          {portofolio ? <Unduh href={portofolio}>{t.portofolio}</Unduh> : null}
        </div>
      </div>
    </section>
  );
}

export function Kenal() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].kenal;
  const { profil } = useIsi().isi;
  return (
    <section id="kenal" className="kenal" data-suasana="#1d2125" tabIndex={-1} aria-labelledby="kenal-judul">
      <Kartu />
      <div className="kenal-isi">
        <h2 id="kenal-judul">{profil.nama}</h2>
        <p className="kenal-peran">{baca(profil.peran, bahasa)}</p>
        <p>{baca(profil.bio, bahasa)}</p>
        {profil.status.id ? <p>{baca(profil.status, bahasa)}</p> : null}
        <div className="pilihan" role="group" aria-label={t.bahasa}>
          {(["id", "en"] as const).map((b) => (
            <button key={b} type="button" lang={b} aria-pressed={bahasa === b} onClick={() => gantiBahasa(b)}>
              {b === "id" ? "Bahasa Indonesia" : "English"}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

