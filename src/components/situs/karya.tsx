"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { namaRepo } from "@/lib/isi/repo";
import type { Karya as SatuKarya } from "@/lib/isi/skema";
import { mintaPantau, usePantauan } from "./ambil";
import { jepit, keTitik, useGulir } from "./gulir";
import { Ikon } from "./ikon";
import { baca, tulisTanggal, useIsi } from "./isi";
import { StudiKasus } from "./studi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

/*
  Halaman berhenti, dan gulungan berubah arah menjadi ke samping. Satu proyek
  mengisi layar pada satu waktu: gambarnya berputar masuk dari kanan, namanya
  bergerak lebih cepat daripada gambarnya. Cahaya di belakangnya adalah gambar
  yang sama, jadi warna ruangan mengikuti proyek yang sedang dilihat.
*/
export function Karya() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].karya;
  const { isi, repo, jumlahRepo } = useIsi();
  const { karya, kontak } = isi;
  const pantau = usePantauan();
  const bagian = useRef<HTMLElement>(null);
  const panel = useRef<(HTMLLIElement | null)[]>([]);
  const tab = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  const [buka, setBuka] = useState<SatuKarya | null>(null);
  const n = karya.length;

  useGulir(bagian, (p) => {
    const kurang = matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* Tiap proyek diam sebentar di tengah sebelum yang berikutnya masuk. */
    const mentah = p * (n - 1);
    const dasar = Math.min(n - 1, Math.floor(mentah));
    const sisa = mentah - dasar;
    const langkah = sisa < 0.22 ? 0 : sisa > 0.78 ? 1 : (sisa - 0.22) / 0.56;
    const x = kurang ? Math.round(mentah) : dasar + langkah * langkah * (3 - 2 * langkah);
    panel.current.forEach((el, i) => el?.style.setProperty("--d", (i - x).toFixed(4)));
    [...(tab.current?.children ?? [])].forEach((el, i) => (el as HTMLElement).style.setProperty("--isi", jepit(p * n - i).toFixed(3)));
    setAktif(Math.round(x));
  });

  useEffect(() => {
    const lihat = new IntersectionObserver(([e]) => e.isIntersecting && mintaPantau(), { rootMargin: "50%" });
    if (bagian.current) lihat.observe(bagian.current);
    return () => lihat.disconnect();
  }, []);

  if (!n) return null;
  return (
    <section id="karya" ref={bagian} className="karya" data-suasana="#0f1113" style={{ "--n": n } as React.CSSProperties} aria-labelledby="karya-judul">
      <div className="karya-layar">
        <h2 id="karya-judul">{t.judul}</h2>
        <ol className="karya-rel">
          {karya.map((k, i) => {
            const r = repo[namaRepo(k.kode) ?? ""];
            const s = pantau.situs.find((x) => x.alamat.replace(/\/$/, "") === k.situs.replace(/\/$/, ""));
            const cek = s?.cek.at(-1);
            const gambar = s?.gambar ?? k.gambar;
            return (
              <li
                key={k.id}
                ref={(el) => {
                  panel.current[i] = el;
                }}
                inert={i !== aktif}
                aria-label={k.nama}
                style={{ "--d": i } as React.CSSProperties}
              >
                {gambar ? (
                  <>
                    <div className="karya-cahaya" aria-hidden="true">
                      <Image src={gambar} alt="" width={64} height={40} sizes="64px" />
                    </div>
                    <div className="karya-gambar bingkai">
                      <span className="bingkai-alamat">{new URL(k.situs).hostname}</span>
                      <Image src={gambar} alt={`${t.gambar} ${k.nama}`} width={1440} height={900} sizes="(max-width: 900px) 92vw, 62vw" />
                    </div>
                  </>
                ) : null}
                <div className="karya-teks">
                  <h3>{k.nama}</h3>
                  <div className="karya-ket">
                    <p>{baca(k.ringkas, bahasa)}</p>
                    <dl>
                      {r?.bahasa.length ? (
                        <div>
                          <dt>{t.dibuat}</dt>
                          <dd>{r.bahasa.slice(0, 2).map((b) => b.nama).join(", ")}</dd>
                        </div>
                      ) : null}
                      {r ? (
                        <div>
                          <dt>{t.diubah}</dt>
                          <dd>{tulisTanggal(r.diperbarui, bahasa)}</dd>
                        </div>
                      ) : null}
                      {cek ? (
                        <div>
                          <dt>{t.status}</dt>
                          <dd data-ok={cek.ok}>{cek.ok ? t.aktif(cek.ms) : t.mati}</dd>
                        </div>
                      ) : null}
                    </dl>
                    <div className="karya-aksi">
                      <a className="tombol tombol-isi" href={k.situs} target="_blank" rel="noreferrer">
                        {t.situs}
                        <span className="sr-only"> {k.nama}</span>
                      </a>
                      <button type="button" className="tombol" onClick={() => setBuka(k)}>
                        {t.studi}
                        <span className="sr-only"> {k.nama}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="karya-bawah">
          <div ref={tab} className="karya-pilih" role="group" aria-label={t.pilih}>
            {karya.map((k, i) => (
              <button key={k.id} type="button" aria-pressed={i === aktif} onClick={() => keTitik(bagian.current, n > 1 ? i / (n - 1) : 0)}>
                {k.nama}
              </button>
            ))}
          </div>
          {kontak.github ? (
            <a className="tombol karya-semua" href={`${kontak.github}?tab=repositories`} target="_blank" rel="noreferrer">
              <Ikon nama="github" />
              {t.semua(jumlahRepo)}
            </a>
          ) : null}
        </div>
      </div>
      <StudiKasus karya={buka} repo={buka ? namaRepo(buka.kode) : null} tutup={() => setBuka(null)} />
    </section>
  );
}
