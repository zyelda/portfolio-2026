"use client";

import { useRef, useState, type FormEvent } from "react";
import { Arus, riakkan } from "./arus";
import { Ikon } from "./ikon";
import { baca, useIsi, waLink } from "./isi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

const tenang = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/*
  Satu kolom tulis yang langsung menuju WhatsApp. Bidang birunya lahir dari
  bentuk kolom itu sendiri saat halaman digulir (lihat .bantuan di situs.css).
*/
export function Bantuan() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].bantuan;
  const { isi } = useIsi();
  const [tulis, setTulis] = useState("");
  const [terkirim, setTerkirim] = useState<{ teks: string; url: string; terbuka: boolean } | null>(null);
  const kolom = useRef<HTMLTextAreaElement>(null);
  const bidang = useRef<HTMLFormElement>(null);
  const gelembung = useRef<HTMLDivElement>(null);
  const ketikan = useRef(0);

  /* Contoh yang dipilih diketikkan ke kolom, supaya jelas pesannya masih bisa diubah. */
  const isiDengan = (pesan: string) => {
    cancelAnimationFrame(ketikan.current);
    setTerkirim(null);
    const selesai = () => {
      const el = kolom.current;
      el?.focus({ preventScroll: true });
      requestAnimationFrame(() => el?.setSelectionRange(pesan.length, pesan.length));
    };
    if (tenang()) {
      setTulis(pesan);
      return selesai();
    }
    let mulai = 0;
    const jalan = (kini: number) => {
      mulai ||= kini;
      const n = Math.min(pesan.length, Math.ceil((kini - mulai) / 11));
      setTulis(pesan.slice(0, n));
      if (n < pesan.length) ketikan.current = requestAnimationFrame(jalan);
      else selesai();
    };
    ketikan.current = requestAnimationFrame(jalan);
  };

  const kirim = (e?: FormEvent) => {
    e?.preventDefault();
    const teks = tulis.trim();
    if (!teks) return kolom.current?.focus();
    cancelAnimationFrame(ketikan.current);
    const url = waLink(isi.kontak.telepon, teks);
    const buka = () => {
      const jendela = window.open(url, "_blank");
      if (jendela) jendela.opener = null;
      setTerkirim({ teks, url, terbuka: Boolean(jendela) });
      setTulis("");
    };
    const g = gelembung.current;
    const b = bidang.current;
    if (!g || !b || tenang()) return buka();
    /* Isi kolom menjadi gelembung pesan, menciut ke tombol, lalu melesat keluar layar. */
    g.textContent = teks;
    b.dataset.kirim = "1";
    const lebar = b.clientWidth;
    const gerak = g.animate(
      [
        { opacity: 1, transform: "translate(0, 0) scale(1)", borderRadius: "34px" },
        { opacity: 1, transform: `translate(${lebar * 0.2}px, -46px) scale(.72) rotate(-3deg)`, borderRadius: "26px 26px 6px 26px", offset: 0.45, easing: "cubic-bezier(.6,0,.9,.4)" },
        { opacity: 0, transform: `translate(${lebar * 0.62}px, -${innerHeight * 0.62}px) scale(.3) rotate(9deg)`, borderRadius: "26px 26px 6px 26px" },
      ],
      { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
    gerak.finished.then(
      () => {
        delete b.dataset.kirim;
        buka();
      },
      () => delete b.dataset.kirim
    );
  };

  return (
    <section id="bantuan" className="bantuan" data-suasana="#121518" aria-labelledby="bantuan-judul" onPointerDown={(e) => riakkan(e.clientX, e.clientY, 1)}>
      <Arus />
      <div className="bantuan-isi">
        <h2 id="bantuan-judul">
          <label htmlFor="kebutuhan">{t.judul}</label>
        </h2>
        <form ref={bidang} className="bantuan-kolom" onSubmit={kirim}>
          <textarea
            ref={kolom}
            id="kebutuhan"
            rows={1}
            maxLength={400}
            value={tulis}
            placeholder={t.contoh}
            onChange={(e) => {
              cancelAnimationFrame(ketikan.current);
              setTulis(e.target.value);
              setTerkirim(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                kirim();
              }
            }}
          />
          <button type="submit" aria-label={t.kirim} data-siap={tulis.trim() ? "" : undefined}>
            <Ikon nama="whatsapp" ukuran={30} />
          </button>
          <div ref={gelembung} className="bantuan-gelembung" aria-hidden="true" />
        </form>
        <div className="bantuan-bawah">
          <p role="status">
            {terkirim ? (
              <>
                {terkirim.terbuka ? t.terkirim : t.tertahan}{" "}
                <a className="tautan" href={terkirim.url} target="_blank" rel="noreferrer">
                  {t.lagi}
                </a>
              </>
            ) : null}
          </p>
          {terkirim ? null : (
            <ul>
              {isi.bantuan.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => isiDengan(baca(b.pesan, bahasa))}>
                    {baca(b.kalimat, bahasa)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
