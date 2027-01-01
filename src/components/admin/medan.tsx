"use client";

import { useId, useState, type ReactNode } from "react";
import type { Dwi, Medan } from "@/lib/isi/skema";
import { MAKS_BERKAS, gambarDariPdf, siapkanGambar } from "./berkas";

type Ubah = (baru: Record<string, unknown>) => void;
type Props = { medan: Medan; nilai: unknown; ubah: Ubah; simpanFile: (file: File) => string };

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function Bungkus({ medan, untuk, children }: { medan: Medan; untuk?: string; children: ReactNode }) {
  const label = (
    <>
      {medan.label}
      {medan.wajib ? null : <span className="opsional"> (boleh kosong)</span>}
    </>
  );
  return (
    <div className="medan">
      {untuk ? <label htmlFor={untuk}>{label}</label> : <p className="medan-label">{label}</p>}
      {children}
      {medan.petunjuk ? <p className="medan-petunjuk">{medan.petunjuk}</p> : null}
    </div>
  );
}

function PilihBerkas({ medan, nilai, ubah, simpanFile }: Props) {
  const id = useId();
  const [kabar, setKabar] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const alamat = String(nilai ?? "");
  const pdf = medan.jenis === "pdf";

  const pilih = async (file: File | undefined) => {
    if (!file) return;
    setKabar("");
    if (file.size > MAKS_BERKAS) return setKabar("Berkas maksimal 15 MB.");
    setSibuk(true);
    try {
      if (!pdf) {
        ubah({ [medan.kunci]: simpanFile(await siapkanGambar(file)) });
      } else if (file.type !== "application/pdf") {
        setKabar("Pilih berkas PDF.");
      } else {
        const baru: Record<string, unknown> = { [medan.kunci]: simpanFile(file) };
        if (medan.pratinjau) {
          setKabar("Membuat gambar pratinjau");
          baru[medan.pratinjau] = simpanFile(await gambarDariPdf(file));
        }
        ubah(baru);
        setKabar(`${file.name} siap disimpan.`);
      }
    } catch (error) {
      console.error(error);
      setKabar(pdf ? "PDF tidak bisa dibaca. Coba berkas lain." : error instanceof Error ? error.message : "Gambar tidak terbaca.");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <Bungkus medan={medan} untuk={id}>
      <div className="berkas">
        {!pdf && alamat ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={alamat} alt="" width={200} height={140} />
        ) : null}
        <div>
          <input
            id={id}
            type="file"
            accept={pdf ? "application/pdf" : "image/jpeg,image/png,image/webp,image/avif"}
            disabled={sibuk}
            onChange={(e) => {
              void pilih(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {alamat ? (
            <p className="berkas-aksi">
              {alamat.startsWith("blob:") ? null : (
                <a href={alamat} target="_blank" rel="noreferrer" className="teks-tombol">
                  Buka berkas sekarang
                </a>
              )}
              {medan.wajib ? null : (
                <button type="button" className="teks-tombol" onClick={() => ubah({ [medan.kunci]: "" })}>
                  Kosongkan
                </button>
              )}
            </p>
          ) : null}
        </div>
      </div>
      {medan.bolehTautan ? (
        <input
          type="url"
          aria-label={`${medan.label}, atau tempel tautan`}
          placeholder="Atau tempel tautan https"
          value={alamat.startsWith("blob:") ? "" : alamat}
          onChange={(e) => ubah({ [medan.kunci]: e.target.value })}
        />
      ) : null}
      <p className="medan-kabar" role="status">
        {kabar}
      </p>
    </Bungkus>
  );
}

function Waktu({ medan, nilai, ubah }: Props) {
  const id = useId();
  const [tahun = "", bulan = ""] = String(nilai ?? "").split("-");
  const tulis = (t: string, b: string) => ubah({ [medan.kunci]: t ? (b ? `${t}-${b}` : t) : "" });
  return (
    <Bungkus medan={medan} untuk={id}>
      <div className="waktu">
        <input id={id} inputMode="numeric" placeholder="Tahun" value={tahun} maxLength={4} onChange={(e) => tulis(e.target.value.replace(/\D/g, ""), bulan)} />
        <select aria-label={`${medan.label}, bulan`} value={bulan} onChange={(e) => tulis(tahun, e.target.value)} disabled={!tahun}>
          <option value="">Tanpa bulan</option>
          {BULAN.map((b, i) => (
            <option key={b} value={String(i + 1).padStart(2, "0")}>
              {b}
            </option>
          ))}
        </select>
      </div>
    </Bungkus>
  );
}

/* Satu kolom formulir, bentuknya mengikuti jenis medan di skema. */
export function MedanIsi(props: Props) {
  const { medan, nilai, ubah } = props;
  const id = useId();
  const { kunci, jenis, maks } = medan;

  if (jenis === "gambar" || jenis === "pdf") return <PilihBerkas {...props} />;
  if (jenis === "waktu") return <Waktu {...props} />;
  if (jenis === "centang") {
    return (
      <label className="centang">
        <input type="checkbox" checked={nilai === true} onChange={(e) => ubah({ [kunci]: e.target.checked })} />
        {medan.label}
      </label>
    );
  }
  if (jenis === "pilihan") {
    return (
      <Bungkus medan={medan} untuk={id}>
        <select id={id} value={String(nilai ?? "")} onChange={(e) => ubah({ [kunci]: e.target.value })}>
          {medan.pilihan?.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Bungkus>
    );
  }
  if (jenis === "dwi" || jenis === "dwiPanjang") {
    const isi = (nilai ?? { id: "", en: "" }) as Dwi;
    const Kotak = jenis === "dwi" ? "input" : "textarea";
    return (
      <Bungkus medan={medan}>
        <div className="dwi">
          {(["id", "en"] as const).map((b) => (
            <div key={b}>
              <label htmlFor={`${id}-${b}`}>
                {b === "id" ? "Indonesia" : "Inggris"}
                <span className="sr-only"> untuk {medan.label}</span>
              </label>
              <Kotak id={`${id}-${b}`} lang={b} value={isi[b]} maxLength={maks} placeholder={b === "en" ? "Kosong berarti memakai teks Indonesia" : undefined} onChange={(e) => ubah({ [kunci]: { ...isi, [b]: e.target.value } })} />
            </div>
          ))}
        </div>
      </Bungkus>
    );
  }
  const Kotak = jenis === "panjang" ? "textarea" : "input";
  return (
    <Bungkus medan={medan} untuk={id}>
      <Kotak
        id={id}
        {...(Kotak === "input" ? { type: { tautan: "url", email: "email", telepon: "tel" }[jenis as string] ?? "text" } : {})}
        placeholder={jenis === "tautan" ? "https://" : undefined}
        value={String(nilai ?? "")}
        maxLength={maks}
        onChange={(e) => ubah({ [kunci]: e.target.value })}
      />
    </Bungkus>
  );
}
