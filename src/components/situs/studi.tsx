"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Karya } from "@/lib/isi/skema";
import type { Detail } from "@/lib/server/github";
import { useAmbil } from "./ambil";
import { baca, tulisTanggal } from "./isi";
import { JawabanAi, useTanya } from "./jawab";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

/* Repo yang baru beberapa minggu tetap digambar dalam rentang dua belas minggu. */
const rentang = (minggu: Detail["minggu"]) => {
  const kurang = Math.max(0, 12 - minggu.length);
  const awal = Date.parse(minggu[0].mulai);
  const kosong = Array.from({ length: kurang }, (_, i) => ({ mulai: new Date(awal - (kurang - i) * 7 * 86_400_000).toISOString().slice(0, 10), jumlah: 0 }));
  return [...kosong, ...minggu];
};

/* Studi kasus yang isinya selalu mengikuti repo: bahasa, ritme commit, perubahan terakhir, dan tanya kode. */
export function StudiKasus({ karya, repo, tutup }: { karya: Karya | null; repo: string | null; tutup: () => void }) {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].studi;
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, ulang] = useAmbil<Detail>(repo ? `/api/repo?nama=${encodeURIComponent(repo)}` : null);
  const { jawab, kirim, kosongkan } = useTanya(repo);
  const [tulis, setTulis] = useState("");

  useEffect(() => {
    if (karya && !dialog.current?.open) dialog.current?.showModal();
  }, [karya]);

  const d = data.kind === "siap" ? data.data : null;
  const minggu = d?.minggu.length ? rentang(d.minggu) : [];
  const puncak = Math.max(1, ...minggu.map((m) => m.jumlah));
  return (
    <dialog
      ref={dialog}
      className="studi"
      aria-labelledby="studi-judul"
      onClose={() => {
        setTulis("");
        kosongkan();
        tutup();
      }}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
    >
      {karya ? (
        <div className="studi-isi">
          <div className="studi-kepala">
            <h3 id="studi-judul">{karya.nama}</h3>
            <button type="button" className="tombol" onClick={() => dialog.current?.close()}>
              {t.tutup}
            </button>
          </div>
          <p className="studi-ringkas">{baca(karya.ringkas, bahasa)}</p>

          {data.kind === "memuat" ? <p role="status">{t.memuat}</p> : null}
          {data.kind === "gagal" ? (
            <p role="alert">
              {t.gagal}{" "}
              <button type="button" className="teks-tombol" onClick={ulang}>
                {t.ulang}
              </button>
            </p>
          ) : null}
          {d ? (
            <div className="studi-data">
              <section aria-labelledby="studi-bahasa">
                <h4 id="studi-bahasa">{t.bahasa}</h4>
                {d.bahasa.length ? (
                  <ul className="studi-bahasa">
                    {d.bahasa.slice(0, 5).map((b) => (
                      <li key={b.nama} style={{ "--p": b.persen / 100 } as React.CSSProperties}>
                        <span>{b.nama}</span>
                        <span>{b.persen.toLocaleString(bahasa === "id" ? "id-ID" : "en-US")}%</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{t.tanpaBahasa}</p>
                )}
              </section>
              <section aria-labelledby="studi-ritme">
                <h4 id="studi-ritme">{t.ritme(d.commit)}</h4>
                <div className="studi-minggu" role="img" aria-label={t.ritmeLabel(d.commit, tulisTanggal(minggu[0]?.mulai ?? d.dibuat, bahasa), tulisTanggal(d.diperbarui, bahasa))}>
                  {minggu.map((m) => (
                    <span key={m.mulai} title={`${tulisTanggal(m.mulai, bahasa)}: ${m.jumlah}`} style={{ "--p": m.jumlah / puncak } as React.CSSProperties} />
                  ))}
                </div>
                <p className="studi-rentang">
                  <span>{tulisTanggal(minggu[0]?.mulai ?? d.dibuat, bahasa)}</span>
                  <span>{tulisTanggal(d.diperbarui, bahasa)}</span>
                </p>
              </section>
              <section aria-labelledby="studi-terakhir">
                <h4 id="studi-terakhir">{t.terakhir}</h4>
                <ol className="studi-commit">
                  {d.terakhir.map((c) => (
                    <li key={c.url}>
                      <a href={c.url} target="_blank" rel="noreferrer">
                        {c.pesan}
                      </a>
                      <span>{tulisTanggal(c.tanggal, bahasa)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          ) : null}

          {repo ? (
            <section className="studi-tanya" aria-labelledby="studi-tanya">
              <h4 id="studi-tanya">
                <label htmlFor="soal-kode">{t.tanya}</label>
              </h4>
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  void kirim(tulis);
                }}
              >
                <input id="soal-kode" value={tulis} maxLength={300} autoComplete="off" placeholder={t.contoh} onChange={(e) => setTulis(e.target.value)} />
                <button type="submit" className="tombol tombol-isi" disabled={jawab.kind === "tunggu" || !tulis.trim()}>
                  {t.kirim}
                </button>
              </form>
              <JawabanAi jawab={jawab} />
            </section>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
