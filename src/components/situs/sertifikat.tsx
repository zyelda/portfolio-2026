"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { tulisWaktu, useIsi } from "./isi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

const AWAL = 6;

/* Selembar meja terang naik dari bawah, lalu kertasnya dibagikan satu per satu. */
export function Sertifikat() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].sertifikat;
  const dialog = useRef<HTMLDialogElement>(null);
  const { sertifikat } = useIsi().isi;
  const [pilih, setPilih] = useState<(typeof sertifikat)[number] | null>(null);
  const [semua, setSemua] = useState(false);
  if (!sertifikat.length) return null;

  return (
    <section id="sertifikat" className="sertifikat" data-suasana="#17191c" aria-labelledby="sertifikat-judul">
      <h2 id="sertifikat-judul">{t.judul}</h2>
      <ul>
        {(semua ? sertifikat : sertifikat.slice(0, AWAL)).map((s) => (
          <li key={s.id}>
            <button
              type="button"
              aria-label={`${t.perbesar}: ${s.judul}`}
              onClick={() => {
                setPilih(s);
                dialog.current?.showModal();
              }}
            >
              <Image src={s.gambar} alt="" width={1600} height={1132} sizes="(max-width: 700px) 90vw, 46vw" />
            </button>
            <h3>{s.judul}</h3>
            <p>{[s.penerbit, tulisWaktu(s.tanggal, bahasa)].filter(Boolean).join(", ")}</p>
          </li>
        ))}
      </ul>
      {!semua && sertifikat.length > AWAL ? (
        <button type="button" className="tombol sertifikat-semua" onClick={() => setSemua(true)}>
          {t.semua(sertifikat.length)}
        </button>
      ) : null}
      <dialog ref={dialog} className="kertas-dialog" aria-label={pilih?.judul} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        {pilih ? (
          <>
            <Image src={pilih.gambar} alt={`${t.judul} ${pilih.judul}`} width={1600} height={1132} sizes="90vw" />
            <div>
              <p>
                {pilih.judul}
                {pilih.nomor ? <small>{pilih.nomor}</small> : null}
              </p>
              {pilih.pdf ? (
                <a className="tombol tombol-isi" href={pilih.pdf} target="_blank" rel="noreferrer">
                  {t.buka}
                </a>
              ) : null}
              <button type="button" className="tombol" onClick={() => dialog.current?.close()}>
                {t.tutup}
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </section>
  );
}
