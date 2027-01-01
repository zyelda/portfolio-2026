"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { mintaPantau, periksaSitus, usePantauan } from "./ambil";
import { tulisTanggal } from "./isi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

/*
  Situs yang benar-benar tayang, diperiksa langsung. Titik di tiap jalur
  berlari sepanjang barisnya dalam waktu jawab situs itu yang diperlambat empat
  kali, jadi yang cepat dan yang lambat terlihat tanpa membaca angkanya.
*/
export function Pantau() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].pantau;
  const { kind, memeriksa, situs: semua } = usePantauan();
  /* Yang belum punya screenshot menunggu gilirannya dan belum ditampilkan. */
  const situs = semua.filter((x) => x.gambar);
  const bagian = useRef<HTMLElement>(null);
  const [pilih, setPilih] = useState<string | null>(null);

  useEffect(() => {
    const lihat = new IntersectionObserver(([e]) => e.isIntersecting && mintaPantau(), { rootMargin: "50%" });
    if (bagian.current) lihat.observe(bagian.current);
    return () => lihat.disconnect();
  }, []);

  const s = situs.find((x) => x.id === pilih) ?? situs[0];
  const puncak = Math.max(1, ...situs.flatMap((x) => x.cek.map((c) => c.ms)));
  const kapan = situs.map((x) => x.cek.at(-1)?.t ?? "").sort().at(-1);
  return (
    <section id="pantau" ref={bagian} className="pantau" data-suasana="#161b1f" aria-labelledby="pantau-judul">
      <div className="pantau-kepala">
        <h2 id="pantau-judul">{t.judul}</h2>
        <button type="button" className="tombol pantau-periksa" disabled={memeriksa || kind === "memuat"} data-jalan={memeriksa || undefined} onClick={() => void periksaSitus()}>
          {memeriksa ? t.memeriksa : t.periksa}
        </button>
      </div>
      {kind === "gagal" ? (
        <p role="alert">{t.gagal}</p>
      ) : !situs.length ? (
        <p role="status">{kind === "memuat" ? t.memuat : t.kosong}</p>
      ) : (
        <div className="pantau-papan">
          <ul aria-busy={memeriksa}>
            {situs.map((x) => {
              const cek = x.cek.at(-1);
              return (
                <li key={x.id} data-pilih={x.id === s?.id || undefined} onPointerEnter={(e) => e.pointerType !== "touch" && setPilih(x.id)}>
                  <a href={x.alamat} target="_blank" rel="noreferrer" onFocus={() => setPilih(x.id)}>
                    <span className="pantau-nama">{x.nama}</span>
                    <span className="pantau-waktu" data-ok={cek ? cek.ok : undefined}>
                      {!cek ? t.belum : cek.ok ? `${cek.ms} ms` : t.mati}
                    </span>
                  </a>
                  <span className="pantau-riwayat" role="img" aria-label={t.riwayat(x.cek.length)}>
                    {x.cek.map((c) => (
                      <span key={c.t} data-ok={c.ok} style={{ "--p": Math.sqrt(c.ms / puncak) } as React.CSSProperties} />
                    ))}
                  </span>
                  {cek?.ok ? <span key={cek.t} className="pantau-lari" style={{ "--ms": `${Math.min(6000, cek.ms * 4)}ms` } as React.CSSProperties} aria-hidden="true" /> : null}
                </li>
              );
            })}
          </ul>
          <div className="pantau-sisi">
            <div className="karya-cahaya" aria-hidden="true">
              {situs.map((x) => (
                <Image key={x.id} src={x.gambar!} alt="" data-tampil={x.id === s?.id || undefined} width={64} height={40} sizes="64px" />
              ))}
            </div>
            <div className="pantau-layar bingkai">
              <span className="bingkai-alamat">{s ? new URL(s.alamat).hostname : ""}</span>
              <div>
                {situs.map((x) => (
                  <Image key={x.id} src={x.gambar!} alt={x.id === s?.id ? t.gambar(x.nama) : ""} data-tampil={x.id === s?.id || undefined} width={1280} height={800} loading="eager" sizes="(max-width: 760px) 92vw, 52vw" />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {kapan ? <p className="pantau-catatan">{s?.gambarPada ? `${t.diambil(tulisTanggal(s.gambarPada, bahasa))}. ` : ""}{t.catatan(new Date(kapan).toLocaleTimeString(bahasa === "id" ? "id-ID" : "en-GB", { hour: "2-digit", minute: "2-digit" }))}</p> : null}
    </section>
  );
}
