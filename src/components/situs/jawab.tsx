"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Jawaban } from "@/lib/server/ai";
import { Ikon } from "./ikon";
import { useIsi, waLink } from "./isi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

export type Jawab = { kind: "diam" } | { kind: "tunggu" | "gagal"; tanya: string; teks: string } | ({ kind: "siap"; tanya: string } & Jawaban);

/* Satu percakapan pendek dengan /api/chat. repo diisi kalau pertanyaannya khusus isi kode satu proyek. */
export function useTanya(repo: string | null = null) {
  const t = TEKS[useBahasa()].tanya;
  const [jawab, setJawab] = useState<Jawab>({ kind: "diam" });
  const sebelum = useRef("");
  const nomor = useRef(0);

  const kirim = async (soal: string): Promise<boolean> => {
    const tanya = soal.trim();
    if (!tanya || jawab.kind === "tunggu") return false;
    const ini = ++nomor.current;
    setJawab({ kind: "tunggu", tanya, teks: repo ? t.tungguKode : t.tunggu });
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: tanya, repo, sebelum: sebelum.current }) });
      const json = await response.json().catch(() => null);
      if (ini !== nomor.current) return false;
      if (!response.ok || !json?.reply) {
        setJawab({ kind: "gagal", tanya, teks: response.status === 429 ? t.penuh : response.status === 404 ? t.tanpaKode : t.gagal });
        return false;
      }
      sebelum.current = `Penanya: ${tanya} Kamu: ${json.reply}`.slice(0, 690);
      setJawab({ kind: "siap", tanya, ...(json as Jawaban) });
      return true;
    } catch {
      if (ini === nomor.current) setJawab({ kind: "gagal", tanya, teks: t.gagal });
      return false;
    }
  };
  const kosongkan = useCallback(() => {
    nomor.current++;
    sebelum.current = "";
    setJawab({ kind: "diam" });
  }, []);
  return { jawab, kirim, kosongkan };
}

/* Kalimat pertama adalah jawabannya, sisanya penjelasan. Titik di tengah nama seperti Next.js tidak memotong. */
const belah = (teks: string) => {
  const i = teks.search(/[.!?](?=\s+\S)/);
  return i < 0 ? [teks, ""] : [teks.slice(0, i + 1), teks.slice(i + 1).trim()];
};

function Kata({ teks, dari }: { teks: string; dari: number }) {
  return teks.split(" ").map((kata, i) => (
    <span key={i} style={{ "--i": Math.min(dari + i, 60) } as React.CSSProperties}>
      {kata}{" "}
    </span>
  ));
}

function Tindakan({ tanya, teks }: { tanya: string; teks: string }) {
  const t = TEKS[useBahasa()].tanya;
  const { telepon } = useIsi().isi.kontak;
  const [salin, setSalin] = useState(false);
  useEffect(() => {
    if (!salin) return;
    const jam = setTimeout(() => setSalin(false), 2200);
    return () => clearTimeout(jam);
  }, [salin]);
  return (
    <div className="jawab-aksi">
      <button type="button" onClick={() => navigator.clipboard.writeText(teks).then(() => setSalin(true), () => {})}>
        <Ikon nama={salin ? "centang" : "salin"} ukuran={18} />
        {salin ? t.tersalin : t.salin}
      </button>
      <a href={waLink(telepon, t.pesan(tanya))} target="_blank" rel="noreferrer">
        <Ikon nama="whatsapp" ukuran={18} />
        {t.lanjut}
      </a>
    </div>
  );
}

/*
  Jawaban disusun menurut urutan membacanya: intinya besar di atas,
  penjelasannya lebih kecil, lalu bukti kodenya, dan sumbernya terpisah di
  bawah. Tingginya sudah dipesan saat menunggu supaya halaman tidak melompat.
*/
export function JawabanAi({ jawab }: { jawab: Jawab }) {
  const t = TEKS[useBahasa()].tanya;
  const [inti, lanjut] = jawab.kind === "siap" ? belah(jawab.reply) : ["", ""];
  return (
    <div className="jawab" data-kind={jawab.kind} role="status">
      {jawab.kind === "tunggu" ? (
        <div className="jawab-tunggu">
          <p>{jawab.teks}</p>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </div>
      ) : null}
      {jawab.kind === "gagal" ? <p className="jawab-inti">{jawab.teks}</p> : null}
      {jawab.kind === "siap" ? (
        <>
          <p className="jawab-inti">
            <Kata teks={inti} dari={0} />
          </p>
          {lanjut ? (
            <p className="jawab-lanjut">
              <Kata teks={lanjut} dari={inti.split(" ").length} />
            </p>
          ) : null}
          {jawab.kode.map((k) => (
            <figure key={`${k.path}${k.mulai}`} className="jawab-kode">
              <figcaption>
                <span>{k.path}</span>
                <a href={k.url} target="_blank" rel="noreferrer">
                  {t.baris(k.mulai, k.akhir)}
                </a>
              </figcaption>
              <pre tabIndex={0} aria-label={k.path}>
                <code style={{ counterReset: `baris ${k.mulai - 1}` }}>
                  {k.kode.split("\n").map((b, i) => (
                    <span key={i}>{b || " "}</span>
                  ))}
                </code>
              </pre>
            </figure>
          ))}
          <div className="jawab-kaki">
            {jawab.sumber.length ? (
              <div className="jawab-sumber">
                <span id="jawab-dari">{t.dari}</span>
                <ul aria-labelledby="jawab-dari">
                  {jawab.sumber.map((s) => (
                    <li key={s.nama}>
                      <a href={s.url} target="_blank" rel="noreferrer">
                        <Ikon nama="github" ukuran={18} />
                        {s.nama}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <Tindakan tanya={jawab.tanya} teks={jawab.reply} />
          </div>
        </>
      ) : null}
    </div>
  );
}
