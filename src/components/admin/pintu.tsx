"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Arus, riakkan } from "@/components/situs/arus";
import { IsiPanel } from "./isi-panel";

/*
  Masuk digambarkan sebagai menandatangani. Tanda tangan pemilik mula-mula
  hanya bekas samar di atas garis, mulai tertulis selagi kata sandi diperiksa,
  terhapus kalau salah, dan selesai kalau benar. Setelah itu bidang birunya
  mengecil menjadi menu panel. Sesinya di cookie httpOnly yang dipasang server,
  jadi halaman ini tidak pernah memegang token.
*/

type Tahap = "diam" | "memeriksa" | "cocok";
const TULIS: Record<Tahap, string> = { diam: "0%", memeriksa: "64%", cocok: "100%" };
const tenang = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Bidang biru dan tanda tangan punya nama transisi yang sama di kedua layar. */
const pindah = (arah: "masuk" | "keluar", ganti: () => void) => {
  if (!document.startViewTransition || tenang()) return ganti();
  document.documentElement.dataset.arah = arah;
  document.startViewTransition(() => flushSync(ganti)).finished.finally(() => delete document.documentElement.dataset.arah);
};

function Masuk({ siap, nama, esign, pesanAwal, saatMasuk }: { siap: boolean; nama: string; esign: string; pesanAwal: string; saatMasuk: () => void }) {
  const [sandi, setSandi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [kapital, setKapital] = useState(false);
  const [tahap, setTahap] = useState<Tahap>("diam");
  const [pesan, setPesan] = useState(siap ? pesanAwal : "Kata sandi admin belum dipasang di server. Isi ADMIN_PASSWORD dulu.");
  const kolom = useRef<HTMLInputElement>(null);
  const bidang = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) kolom.current?.focus();
  }, []);

  const riak = (kuat: number) => {
    const r = bidang.current?.getBoundingClientRect();
    if (r) riakkan(r.left + r.width / 2, r.top + r.height / 2, kuat);
  };
  const gagal = (teks: string) => {
    setTahap("diam");
    setPesan(teks);
    riak(2.2);
    if (!tenang()) bidang.current?.animate([0, -9, 7, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 360, easing: "ease-out" });
    kolom.current?.focus();
    kolom.current?.select();
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    if (tahap !== "diam") return;
    if (!sandi) return gagal("Tulis kata sandinya dulu.");
    setPesan("");
    setTahap("memeriksa");
    try {
      const r = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: sandi }) });
      if (!r.ok) return gagal((await r.json().catch(() => null))?.error ?? "Akses ditolak.");
      setTahap("cocok");
      riak(1.4);
      setTimeout(saatMasuk, tenang() ? 0 : 520);
    } catch {
      gagal("Server tidak merespons. Periksa koneksimu, lalu coba lagi.");
    }
  };

  const bacaKapital = (e: KeyboardEvent) => setKapital(e.getModifierState("CapsLock"));

  return (
    <div className="masuk" data-tahap={tahap} onPointerDown={(e) => riakkan(e.clientX, e.clientY, 1)}>
      <div className="masuk-latar">
        <Arus deras={tahap === "diam" ? 1 : 3.4} />
      </div>
      <div className="masuk-isi">
        <h1>Halaman pemilik</h1>
        <figure className="masuk-tanda" aria-hidden="true">
          {esign ? (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={esign} alt="" width={1032} height={468} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={esign} alt="" width={1032} height={468} style={{ "--tulis": TULIS[tahap] } as React.CSSProperties} />
            </div>
          ) : null}
          <figcaption>{nama}</figcaption>
        </figure>

        <form onSubmit={kirim}>
          <label htmlFor="admin-password">Kata sandi</label>
          {/* Nama tetap untuk pengelola kata sandi, supaya tidak tertukar dengan akun lain. */}
          <input type="text" name="username" autoComplete="username" value="pemilik" readOnly hidden />
          <div ref={bidang} className="masuk-kolom">
            <input
              ref={kolom}
              id="admin-password"
              name="password"
              type={lihat ? "text" : "password"}
              value={sandi}
              onChange={(e) => {
                setSandi(e.target.value);
                setPesan("");
                const r = e.target.getBoundingClientRect();
                riakkan(Math.min(r.right, r.left + 30 + e.target.value.length * 13), r.top + r.height / 2, 0.55);
              }}
              onKeyDown={bacaKapital}
              onKeyUp={bacaKapital}
              onBlur={() => setKapital(false)}
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={pesan ? true : undefined}
              aria-describedby="masuk-pesan"
            />
            <button
              type="button"
              className="masuk-lihat"
              aria-label={lihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              title={lihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              onClick={() => {
                setLihat(!lihat);
                kolom.current?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M2 12c2.700-4.700 6-7 10-7s7.300 2.300 10 7c-2.700 4.700-6 7-10 7s-7.300-2.300-10-7Z" />
                <circle cx="12" cy="12" r="3.200" fill="currentColor" />
                <path d="M4 3l16 18" className="masuk-coret" />
              </svg>
            </button>
            <button type="submit" className="masuk-kirim" aria-disabled={tahap !== "diam"}>
              {tahap === "memeriksa" ? "Memeriksa" : tahap === "cocok" ? "Diterima" : "Masuk"}
            </button>
          </div>
          <p id="masuk-pesan" role="alert">
            {pesan || (kapital ? "Caps Lock sedang menyala." : "")}
          </p>
        </form>
        <Link href="/" className="masuk-pulang">
          Kembali ke portofolio
        </Link>
      </div>
    </div>
  );
}

export function Pintu({ masuk, siap, nama, esign }: { masuk: boolean; siap: boolean; nama: string; esign: string }) {
  const [sesi, setSesi] = useState(masuk);
  const [pesan, setPesan] = useState("");

  const keluar = useCallback(async () => {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    setPesan("");
    pindah("keluar", () => setSesi(false));
  }, []);
  const habis = useCallback(() => {
    setPesan("Sesi berakhir. Masuk lagi untuk melanjutkan.");
    pindah("keluar", () => setSesi(false));
  }, []);

  return sesi ? <IsiPanel esign={esign} onKeluar={keluar} onSesiHabis={habis} /> : <Masuk siap={siap} nama={nama} esign={esign} pesanAwal={pesan} saatMasuk={() => pindah("masuk", () => setSesi(true))} />;
}
