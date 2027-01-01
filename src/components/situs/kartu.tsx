"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as Pointer } from "react";
import { baca, useIsi } from "./isi";
import { TEKS } from "./teks";
import { useBahasa } from "./toko";

/*
  Kartu nama tegak dengan dua sisi. Depan: foto kecil di kiri, nama, dan tanda tangan asli.
  Belakang: status, kontak, dan QR. Garisnya memakai rumus arus yang sama
  dengan partikel layar pertama, segelnya pola guilloche yang kilaunya
  mengikuti kemiringan, dan garis tipis di tepi bawah adalah nama yang ditulis
  sangat kecil. Di halaman kartu mengikuti kursor. Ditekan, kartu pindah ke
  tengah dan halaman di belakangnya kabur; di sana kartu bisa diseret, dibalik,
  atau diputar dengan tombol panah.
*/

function Sisi() {
  const bahasa = useBahasa();
  const t = TEKS[bahasa].kenal;
  const { isi, qr } = useIsi();
  const { profil, kontak } = isi;
  const [depan, ...sisa] = profil.nama.split(" ");
  const kota = baca(profil.kota, bahasa).replace(/\s*\(.*\)/, "");
  const mikro = `${profil.nama} \u00b7 ${kota} \u00b7 `.repeat(8);
  return (
    <>
      <span className="kartu-tebal" aria-hidden="true">
        {[-3, -1, 1, 3].map((z) => (
          <span key={z} style={{ transform: `translateZ(${z}px)` }} />
        ))}
      </span>
      <span className="kartu-sisi kartu-depan">
        <span className="kd-foto">
          <Image src={profil.foto} alt="" width={899} height={1600} sizes="(max-width: 700px) 40vw, 220px" quality={75} />
        </span>
        <span className="kd-segel" aria-hidden="true" />
        <span className="kd-isi">
          <span className="kd-nama">
            {depan} <span>{sisa.join(" ")}</span>
          </span>
          <span className="kd-peran">{baca(profil.peran, bahasa)}</span>
          <span className="kd-bawah">
            <span>
              {baca(profil.kampus, bahasa)}
              <br />
              {kota}
            </span>
            {profil.esign ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="kd-esign" src={profil.esign} alt="" width={1032} height={468} draggable={false} />
            ) : null}
          </span>
        </span>
        <span className="kartu-mikro" aria-hidden="true">
          {mikro}
        </span>
        <span className="kartu-kilap" />
      </span>
      <span className="kartu-sisi kartu-belakang">
        <span className="kb-status">{baca(profil.status, bahasa) || baca(profil.peran, bahasa)}</span>
        <span className="kb-kontak">
          <span>{kontak.telepon}</span>
          <span>{kontak.email}</span>
          {kontak.github ? <span>{kontak.github.replace("https://", "")}</span> : null}
        </span>
        <span className="kb-qr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" width={160} height={160} />
          <span>{t.pindai}</span>
        </span>
        <span className="kartu-mikro" aria-hidden="true">
          {mikro}
        </span>
        <span className="kartu-kilap" />
      </span>
    </>
  );
}

const atur = (el: HTMLElement | null, x: number, y: number) => {
  el?.style.setProperty("--rx", `${x}deg`);
  el?.style.setProperty("--ry", `${y}deg`);
};

export function Kartu() {
  const t = TEKS[useBahasa()].kenal;
  const tombol = useRef<HTMLButtonElement>(null);
  const kecil = useRef<HTMLSpanElement>(null);
  const besar = useRef<HTMLDivElement>(null);
  const panggung = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const putar = useRef({ x: 0, y: 0 });
  const seret = useRef<{ id: number; x: number; y: number } | null>(null);
  const [buka, setBuka] = useState(false);

  const gerakKecil = (e: Pointer) => {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    atur(kecil.current, -((e.clientY - r.top) / r.height - 0.5) * 22, ((e.clientX - r.left) / r.width - 0.5) * 34);
  };

  /* Kartu besar berangkat dari tempat kartu kecil dan kembali ke sana. */
  const terbang = useCallback((balik: boolean) => {
    const dari = tombol.current?.getBoundingClientRect();
    const ke = panggung.current?.getBoundingClientRect();
    if (!dari || !ke || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const awal = `translate(${dari.left + dari.width / 2 - ke.left - ke.width / 2}px, ${dari.top + dari.height / 2 - ke.top - ke.height / 2}px) scale(${dari.width / ke.width})`;
    return panggung.current!.animate([{ transform: awal }, { transform: "none" }], {
      duration: 480,
      easing: "cubic-bezier(.2,.8,.2,1)",
      direction: balik ? "reverse" : "normal",
      fill: "both",
    });
  }, []);

  const bukaKartu = () => {
    putar.current = { x: 0, y: 0 };
    atur(besar.current, 0, 0);
    dialog.current?.showModal();
    setBuka(true);
    terbang(false)?.finished.then((a) => a.cancel(), () => {});
  };

  const tutupKartu = useCallback(() => {
    const d = dialog.current;
    if (!d?.open || d.dataset.tutup) return;
    putar.current = { x: 0, y: 0 };
    atur(besar.current, 0, 0);
    d.dataset.tutup = "1";
    const selesai = () => {
      delete d.dataset.tutup;
      d.close();
      setBuka(false);
    };
    const a = terbang(true);
    if (a) a.finished.then(() => (selesai(), a.cancel()), selesai);
    else selesai();
  }, [terbang]);

  useEffect(() => {
    const d = dialog.current;
    const batal = (e: Event) => {
      e.preventDefault();
      tutupKartu();
    };
    d?.addEventListener("cancel", batal);
    return () => d?.removeEventListener("cancel", batal);
  }, [tutupKartu]);

  const putarkan = (dx: number, dy: number) => {
    putar.current.y += dx;
    putar.current.x = Math.max(-50, Math.min(50, putar.current.x + dy));
    atur(besar.current, putar.current.x, putar.current.y);
  };

  const balik = () => {
    putar.current = { x: 0, y: (Math.round(putar.current.y / 180) + 1) * 180 };
    atur(besar.current, 0, putar.current.y);
  };

  const panah = (e: KeyboardEvent) => {
    const arah = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (!arah) return;
    e.preventDefault();
    putarkan(arah[0], arah[1]);
  };

  return (
    <>
      <button
        ref={tombol}
        type="button"
        className="kartu-tombol"
        aria-label={t.kartu}
        aria-haspopup="dialog"
        data-terbuka={buka || undefined}
        onClick={bukaKartu}
        onPointerMove={gerakKecil}
        onPointerLeave={() => atur(kecil.current, 0, 0)}
      >
        <span ref={kecil} className="kartu kartu-miring">
          <Sisi />
        </span>
      </button>

      <dialog ref={dialog} className="kartu-dialog" aria-label={t.kartu} onKeyDown={panah} onClick={(e) => e.target === e.currentTarget && tutupKartu()}>
        <div
          ref={panggung}
          className="kartu-panggung"
          onPointerDown={(e) => {
            seret.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
            besar.current?.classList.add("diseret");
          }}
          onPointerMove={(e) => {
            const s = seret.current;
            if (!s || s.id !== e.pointerId) return;
            putarkan((e.clientX - s.x) * 0.55, -(e.clientY - s.y) * 0.35);
            s.x = e.clientX;
            s.y = e.clientY;
          }}
          onPointerUp={() => {
            seret.current = null;
            besar.current?.classList.remove("diseret");
          }}
          onPointerCancel={() => {
            seret.current = null;
            besar.current?.classList.remove("diseret");
          }}
        >
          <div ref={besar} className="kartu" data-besar>
            {buka ? <Sisi /> : null}
          </div>
        </div>
        <p className="kartu-petunjuk">{t.seret}</p>
        <div className="kartu-aksi">
          <button type="button" className="tombol tombol-isi" onClick={balik}>
            {t.balik}
          </button>
          <button type="button" className="tombol" onClick={tutupKartu}>
            {t.tutup}
          </button>
        </div>
      </dialog>
    </>
  );
}
