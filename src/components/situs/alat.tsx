"use client";

import { useState } from "react";
import { baca, useIsi } from "./isi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

const KELOMPOK = ["tampilan", "server", "rilis", "belajar"] as const;
/* Logo aslinya hitam, jadi dibalik supaya terlihat di latar gelap. */
const GELAP = new Set(["apple", "prisma", "hapi"]);

/*
  Tools ditulis sebagai kalimat, bukan deretan kotak. Kalimatnya sendiri
  menjelaskan kegunaannya, logonya sekecil huruf, dan keterangan satu tool
  muncul tepat di atas namanya. Kata-katanya menyala mengikuti gulungan.
*/
export function Alat() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].alat;
  const { isi, bahasaRepo } = useIsi();
  const { alat } = isi;
  const [buka, setBuka] = useState<string | null>(null);
  const daftar = new Intl.ListFormat(bahasa === "en" ? "en-GB" : "id-ID", { type: "conjunction" });

  /* Keterangan digeser secukupnya supaya tidak keluar dari layar. */
  const tampilkan = (id: string, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const lebar = Math.min(300, innerWidth - 32);
    const kiri = Math.min(innerWidth - 16 - lebar, Math.max(16, r.left + r.width / 2 - lebar / 2));
    el.style.setProperty("--geser", `${kiri - r.left}px`);
    el.style.setProperty("--ujung", `${r.left + r.width / 2 - kiri}px`);
    setBuka(id);
  };

  return (
    <section id="alat" className="alat" data-suasana="#1b2126" aria-labelledby="alat-judul">
      <h2 id="alat-judul">{t.judul}</h2>
      <div className="alat-kalimat" data-buka={buka ? "" : undefined}>
        {KELOMPOK.map((k) => {
          const milik = alat.filter((x) => x.kelompok === k);
          if (!milik.length) return null;
          return (
            <p key={k}>
              {t.kelompok[k].split(" ").map((kata, i) => (
                <span key={i} className="alat-kata">
                  {kata}{" "}
                </span>
              ))}
              {daftar.formatToParts(milik.map((_, i) => String(i))).map((bagianTeks, i, semua) => {
                /* Koma menempel pada nama di depannya supaya tidak jatuh ke awal baris. */
                if (bagianTeks.type === "literal")
                  return (
                    <span key={i} className="alat-kata">
                      {bagianTeks.value.replace(/^,/, "")}
                    </span>
                  );
                const tanda = semua[i + 1] ? (semua[i + 1].value.startsWith(",") ? "," : "") : ".";
                const a = milik[Number(bagianTeks.value)];
                const ket = [a.guna ? baca(a.guna, bahasa) : "", bahasaRepo[a.nama] ? t.dipakai(bahasaRepo[a.nama]) : ""].filter(Boolean).join(" ");
                const isiNama = (
                  <>
                    {a.ikon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/tech/${a.ikon}.svg`} alt="" width={28} height={28} loading="lazy" className={GELAP.has(a.ikon) ? "alat-terang" : undefined} />
                    ) : null}
                    {a.nama}
                  </>
                );
                const ekor = tanda ? <span className="alat-kata">{tanda}</span> : null;
                if (!ket)
                  return (
                    <span key={i} className="alat-rapat">
                      <span className="alat-nama">{isiNama}</span>
                      {ekor}
                    </span>
                  );
                return (
                  <span key={i} className="alat-rapat">
                    <button
                      type="button"
                      className="alat-nama"
                      data-buka={buka === a.id || undefined}
                      aria-describedby={`guna-${a.id}`}
                      onPointerEnter={(e) => e.pointerType !== "touch" && tampilkan(a.id, e.currentTarget)}
                      onPointerLeave={(e) => e.pointerType !== "touch" && setBuka(null)}
                      onFocus={(e) => tampilkan(a.id, e.currentTarget)}
                      onBlur={() => setBuka(null)}
                      onClick={(e) => tampilkan(a.id, e.currentTarget)}
                      onKeyDown={(e) => e.key === "Escape" && setBuka(null)}
                    >
                      {isiNama}
                      <span id={`guna-${a.id}`} className="alat-guna" role="tooltip">
                        {ket}
                      </span>
                    </button>
                    {ekor}
                  </span>
                );
              })}
            </p>
          );
        })}
      </div>
    </section>
  );
}
