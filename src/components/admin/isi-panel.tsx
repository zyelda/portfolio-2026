"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Arus, riakkan } from "@/components/situs/arus";
import { SKEMA, URUTAN_ADMIN, butirKosong, type Isi, type KunciIsi } from "@/lib/isi/skema";
import { unggah } from "./berkas";
import { MedanIsi } from "./medan";

/*
  Panel pemilik. Setiap bagian punya draf dan tombol simpan sendiri, jadi
  pindah bagian tidak menghapus perubahan yang belum disimpan. Berkas baru
  menunggu di peramban dan baru diunggah saat tombol simpan ditekan. Menunya
  adalah kartu biru yang sama dengan layar masuk; di sini reliefnya diam dan
  hanya beriak saat ada yang tersimpan, supaya tidak mengganggu pekerjaan.
*/

type Butir = Record<string, unknown> & { id: string; tampil: boolean };
type Kabar = { nada: "ok" | "salah"; teks: string };

const namaButir = (b: Butir) => {
  for (const kunci of ["judul", "nama", "kalimat"]) {
    const v = b[kunci];
    const teks = typeof v === "string" ? v : (v as { id?: string } | undefined)?.id;
    if (teks) return teks;
  }
  return "Belum diberi nama";
};

export function IsiPanel({ esign, onKeluar, onSesiHabis }: { esign: string; onKeluar: () => void; onSesiHabis: () => void }) {
  const [isi, setIsi] = useState<Isi | null>(null);
  const [gagal, setGagal] = useState("");
  const [draf, setDraf] = useState<Partial<Record<KunciIsi, unknown>>>({});
  const [bagian, setBagian] = useState<KunciIsi>(URUTAN_ADMIN[0]);
  const [buka, setBuka] = useState("");
  const [hapus, setHapus] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [kabar, setKabar] = useState<Kabar | null>(null);
  const berkas = useRef(new Map<string, File>());
  const judul = useRef<HTMLHeadingElement>(null);
  const daftarMenu = useRef<HTMLUListElement>(null);
  const tombolSimpan = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const [yakinKeluar, setYakinKeluar] = useState(false);

  const muat = useCallback(() => {
    fetch("/api/admin/isi", { cache: "no-store" })
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (r.status === 401) return onSesiHabis();
        if (!r.ok) throw new Error(json?.error ?? "Isi situs gagal dimuat.");
        setGagal("");
        setIsi(json.isi);
      })
      .catch((e) => setGagal(e instanceof Error ? e.message : "Isi situs gagal dimuat."));
  }, [onSesiHabis]);
  useEffect(() => muat(), [muat]);

  const berubah = Object.keys(draf).length > 0;
  useEffect(() => {
    if (!berubah) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", tahan);
    return () => removeEventListener("beforeunload", tahan);
  }, [berubah]);

  /* Penanda bagian aktif meluncur ke tombolnya. */
  useLayoutEffect(() => {
    const ul = daftarMenu.current;
    if (!ul) return;
    const letak = () => {
      const b = ul.querySelector<HTMLElement>("[aria-current]");
      if (!b?.offsetHeight) return;
      ul.style.setProperty("--y", `${b.offsetTop}px`);
      ul.style.setProperty("--t", `${b.offsetHeight}px`);
    };
    letak();
    const ukuran = new ResizeObserver(letak);
    ukuran.observe(ul);
    return () => ukuran.disconnect();
  }, [bagian, draf, menu]);

  /* Ctrl+S atau Cmd+S menyimpan bagian yang sedang dibuka. */
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      tombolSimpan.current?.click();
    };
    addEventListener("keydown", tekan);
    return () => removeEventListener("keydown", tekan);
  }, []);

  const aturan = SKEMA[bagian];
  const nilai = draf[bagian] ?? isi?.[bagian];
  const daftar = aturan.jenis === "daftar" && nilai ? (nilai as Butir[]) : [];
  const kotor = bagian in draf;
  const status = sibuk ? "Menyimpan" : (kabar?.teks ?? (kotor ? "Ada perubahan yang belum disimpan." : ""));

  const tulis = (baru: unknown) => {
    setKabar(null);
    setDraf((d) => ({ ...d, [bagian]: baru }));
  };
  const ubahButir = (id: string, baru: Record<string, unknown>) => tulis(daftar.map((b) => (b.id === id ? { ...b, ...baru } : b)));
  const simpanFile = (file: File) => {
    const url = URL.createObjectURL(file);
    berkas.current.set(url, file);
    return url;
  };

  const tambah = () => {
    const id = crypto.randomUUID();
    tulis([{ id, tampil: true, ...butirKosong(aturan.medan) }, ...daftar]);
    setBuka(id);
  };
  const geser = (i: number, arah: number) => {
    const baru = [...daftar];
    [baru[i], baru[i + arah]] = [baru[i + arah], baru[i]];
    tulis(baru);
  };
  const batalkan = () => {
    setDraf((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== bagian)));
    setBuka("");
    setKabar(null);
  };

  const simpan = async () => {
    setSibuk(true);
    setKabar(null);
    try {
      /* Alamat blob: sementara diganti alamat hasil unggahan. */
      let teks = JSON.stringify(nilai);
      const baru = [...berkas.current].filter(([url]) => teks.includes(`"${url}"`));
      for (const [url, alamat] of await Promise.all(baru.map(async ([url, file]) => [url, await unggah(bagian, file)]))) teks = teks.replaceAll(`"${url}"`, JSON.stringify(alamat));

      const r = await fetch("/api/admin/isi", { method: "PUT", headers: { "Content-Type": "application/json" }, body: `{"bagian":${JSON.stringify(bagian)},"nilai":${teks}}` });
      const json = await r.json().catch(() => null);
      if (r.status === 401) return onSesiHabis();
      if (!r.ok) throw new Error(json?.error ?? "Gagal disimpan. Coba lagi.");
      for (const [url] of baru) {
        URL.revokeObjectURL(url);
        berkas.current.delete(url);
      }
      setIsi((lama) => (lama ? { ...lama, [bagian]: json.nilai } : lama));
      batalkan();
      setKabar({ nada: "ok", teks: "Tersimpan. Muat ulang halaman depan untuk melihatnya." });
      const letak = daftarMenu.current?.querySelector("[aria-current]")?.getBoundingClientRect();
      if (letak) riakkan(letak.left + letak.width / 2, letak.top + letak.height / 2, 1.8);
    } catch (e) {
      setKabar({ nada: "salah", teks: e instanceof Error ? e.message : "Gagal disimpan. Coba lagi." });
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="panel">
      <aside data-menu={menu || undefined}>
        <Arus mengalir={false} />
        <div className="panel-isi">
          <div className="panel-kepala">
            {esign ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={esign} alt="" width={1032} height={468} />
            ) : null}
            <h1>Halaman pemilik</h1>
          </div>
          <button type="button" className="panel-menu" aria-expanded={menu} aria-controls="panel-daftar" onClick={() => setMenu(!menu)}>
            <span>{aturan.judul}</span>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M12 17 3.500 8.500l2-2L12 13l6.500-6.500 2 2z" fill="currentColor" />
            </svg>
          </button>
          <nav id="panel-daftar" aria-label="Bagian situs">
            <ul ref={daftarMenu}>
              {URUTAN_ADMIN.map((k) => {
                const n = SKEMA[k].jenis === "daftar" ? ((draf[k] ?? isi?.[k]) as Butir[] | undefined)?.length : undefined;
                return (
                  <li key={k}>
                    <button
                      type="button"
                      aria-current={k === bagian ? "page" : undefined}
                      onClick={() => {
                        setBagian(k);
                        setBuka("");
                        setHapus("");
                        setKabar(null);
                        setMenu(false);
                        scrollTo({ top: 0, behavior: "instant" });
                        judul.current?.focus({ preventScroll: true });
                      }}
                    >
                      <span>
                        {SKEMA[k].judul}
                        {k in draf ? <span className="belum">belum disimpan</span> : null}
                      </span>
                      {n === undefined ? null : (
                        <span className="jumlah">
                          {n}
                          <span className="sr-only"> isi</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="panel-keluar">
            {yakinKeluar ? (
              <p role="alert">
                Ada perubahan yang belum disimpan.
                <button type="button" onClick={onKeluar}>
                  Buang dan keluar
                </button>
                <button type="button" onClick={() => setYakinKeluar(false)}>
                  Tetap di sini
                </button>
              </p>
            ) : (
              <>
                <Link href="/" target="_blank">
                  Lihat situs
                </Link>
                <button type="button" onClick={() => (berubah ? setYakinKeluar(true) : onKeluar())}>
                  Keluar
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      <section aria-labelledby="bagian-judul">
        <header>
          <div>
            <h2 id="bagian-judul" ref={judul} tabIndex={-1}>
              {aturan.judul}
            </h2>
            <p>{aturan.keterangan}</p>
          </div>
          {aturan.jenis === "daftar" ? (
            <button type="button" className="tombol tombol-isi" onClick={tambah} disabled={!isi || sibuk || daftar.length >= aturan.maks}>
              Tambah {aturan.satuan}
            </button>
          ) : null}
        </header>

        {isi ? (
          <fieldset key={bagian} disabled={sibuk}>
            <legend className="sr-only">{aturan.judul}</legend>
            {aturan.jenis === "satu" ? (
              <div className="formulir">
                {aturan.medan.map((m) => (
                  <MedanIsi key={`${bagian}-${m.kunci}`} medan={m} nilai={(nilai as Record<string, unknown>)[m.kunci]} ubah={(baru) => tulis({ ...(nilai as object), ...baru })} simpanFile={simpanFile} />
                ))}
              </div>
            ) : daftar.length ? (
              <ol className="butir">
                {daftar.map((b, i) => {
                  const terbuka = buka === b.id;
                  const nama = namaButir(b);
                  return (
                    <li key={b.id} data-sembunyi={!b.tampil || undefined}>
                      <div className="butir-kepala">
                        {typeof b.gambar === "string" && b.gambar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={b.gambar} alt="" width={84} height={60} loading="lazy" />
                        ) : null}
                        <h3>
                          <button type="button" aria-expanded={terbuka} onClick={() => setBuka(terbuka ? "" : b.id)}>
                            {nama}
                            {b.tampil ? null : <span className="belum">disembunyikan</span>}
                          </button>
                        </h3>
                        {aturan.jenis === "daftar" && aturan.urutOtomatis ? null : (
                          <>
                            <button type="button" className="kotak" aria-label={`Naikkan ${nama}`} disabled={i === 0} onClick={() => geser(i, -1)}>
                              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                                <path d="M12 5l7 8h-5v6h-4v-6H5z" fill="currentColor" />
                              </svg>
                            </button>
                            <button type="button" className="kotak" aria-label={`Turunkan ${nama}`} disabled={i === daftar.length - 1} onClick={() => geser(i, 1)}>
                              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                                <path d="M12 19l-7-8h5V5h4v6h5z" fill="currentColor" />
                              </svg>
                            </button>
                          </>
                        )}
                      </div>
                      {terbuka ? (
                        <div className="formulir">
                          {aturan.medan.map((m) => (
                            <MedanIsi key={m.kunci} medan={m} nilai={b[m.kunci]} ubah={(baru) => ubahButir(b.id, baru)} simpanFile={simpanFile} />
                          ))}
                          <div className="butir-kaki">
                            <label className="centang">
                              <input type="checkbox" checked={b.tampil} onChange={(e) => ubahButir(b.id, { tampil: e.target.checked })} />
                              Tampilkan di situs
                            </label>
                            {hapus === b.id ? (
                              <p>
                                Hapus dari daftar?{" "}
                                <button
                                  type="button"
                                  className="teks-tombol bahaya"
                                  onClick={() => {
                                    tulis(daftar.filter((x) => x.id !== b.id));
                                    setHapus("");
                                  }}
                                >
                                  Ya, hapus
                                </button>{" "}
                                <button type="button" className="teks-tombol" onClick={() => setHapus("")}>
                                  Tidak jadi
                                </button>
                              </p>
                            ) : (
                              <button type="button" className="teks-tombol bahaya" onClick={() => setHapus(b.id)}>
                                Hapus {aturan.satuan}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="kosong">Belum ada {aturan.satuan}. Tekan Tambah {aturan.satuan} untuk mengisi yang pertama.</p>
            )}
          </fieldset>
        ) : (
          <div className="panel-muat">
            <p role={gagal ? "alert" : "status"}>{gagal || "Memuat isi situs"}</p>
            {gagal ? (
              <button type="button" className="tombol" onClick={muat}>
                Coba lagi
              </button>
            ) : (
              [0, 1, 2, 3].map((n) => <span key={n} aria-hidden="true" />)
            )}
          </div>
        )}

        <p role="status" className="sr-only">
          {status}
        </p>
        <div className="simpan" data-tampak={status ? "" : undefined} data-nada={kabar?.nada} data-kotor={kotor || undefined}>
          <p aria-hidden="true" data-nada={kabar?.nada}>{status}</p>
          {kotor || sibuk ? (
            <>
              <button type="button" className="tombol" onClick={batalkan} disabled={sibuk}>
                Batalkan
              </button>
              <button ref={tombolSimpan} type="button" className="tombol tombol-isi" aria-keyshortcuts="Control+S Meta+S" title="Ctrl+S" onClick={simpan} disabled={sibuk}>
                Simpan
              </button>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
