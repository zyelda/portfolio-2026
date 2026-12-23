"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import certsData from "@/data/certificates.json";
import { Board } from "../board";
import { setScene, useSceneValue } from "../scene-store";
import { InkSurface } from "../ink-surface";
import { Kid } from "../kid";
import { btn } from "../ui";

type Certificate = {
  title: string;
  issuer: string;
  date: string;
  credentialId?: string;
  description?: string;
  file: string;
};

const certificates = (certsData as Certificate[]).slice(0, 4);

type Phase = "idle" | "zoom" | "opening" | "open" | "closing" | "sealing";

const EASE = "cubic-bezier(0.2, 0, 0, 1)";

const ENV_W = 260;
const ENV_H = 190;

function Envelope({
  cert,
  index,
  onOpen,
  buttonRef,
  letterRef,
}: {
  cert: Certificate;
  index: number;
  onOpen: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
  letterRef: (el: HTMLSpanElement | null) => void;
}) {
  return (
    <Board id={`env${index}`} beat="certs" style={{ width: ENV_W }}>
      <button
        ref={buttonRef}
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        data-ink="envelope"
        data-seed={index}
        data-letter={ENV_H * 0.62}
        data-pivot="0.5 0"
        className="relative block w-full"
        style={{ height: ENV_H }}
      >
        <span className="sr-only">Buka sertifikat </span>
        <span className="font-crayon absolute inset-x-4 bottom-3 flex h-[72px] items-center justify-center text-center text-[20px] leading-[22px]">{cert.title}</span>
        {/* Letak surat yang sudah keluar, dipakai untuk memulai animasi ke lembar sertifikat. */}
        <span ref={letterRef} aria-hidden="true" className="absolute inset-x-[14px]" style={{ top: -ENV_H * 0.5, height: ENV_H * 0.8 }} />
      </button>
    </Board>
  );
}

/*
  Sertifikat disimpan di amplop yang tergantung di dahan. Klik satu amplop:
  kamera mendekat ke amplop itu, tutup amplop terbuka, surat keluar, lalu
  surat membesar menjadi lembar sertifikat. Menutup memutar urutan yang sama
  ke belakang: penampil mengecil kembali menjadi surat, surat masuk, tutup
  amplop menutup, dan kamera kembali ke deretan amplop.
*/
export function CertificateBoards() {
  const [active, setActive] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const reduced = useSceneValue("reduced");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const letters = useRef<(HTMLSpanElement | null)[]>([]);
  const contentRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const returnTo = useRef<number | null>(null);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => clearTimeout(t));
  }, []);

  const open = (index: number) => {
    if (phase !== "idle") return;
    setActive(index);
    setScene({ certIndex: index });
    if (reduced) {
      setPhase("open");
      return;
    }
    setPhase("zoom");
    later(620, () => {
      setPhase("opening");
      setScene({ certOpen: true });
    });
    later(620 + 760, () => setPhase("open"));
  };

  /* Surat masuk lagi, tutup amplop menutup, lalu kamera mundur. */
  const seal = (index: number) => {
    returnTo.current = index;
    setScene({ certOpen: false });
    if (reduced) {
      setScene({ certIndex: -1 });
      setPhase("idle");
      setActive(null);
      return;
    }
    setPhase("sealing");
    later(700, () => setScene({ certIndex: -1 }));
    later(1320, () => {
      setPhase("idle");
      setActive(null);
    });
  };

  const close = () => {
    if (phase !== "open" || active === null) return;
    const index = active;
    const content = contentRef.current;
    const letter = letters.current[index];
    if (reduced || !content || !letter) {
      seal(index);
      return;
    }
    setPhase("closing");
    const from = content.getBoundingClientRect();
    const to = letter.getBoundingClientRect();
    content.querySelector<HTMLElement>("[data-inner]")?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 160,
      fill: "forwards",
    });
    const animation = content.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`,
        },
      ],
      { duration: 380, easing: "cubic-bezier(0.3, 0, 0.8, 0.15)", fill: "forwards" }
    );
    animation.onfinish = () => seal(index);
  };

  /* Wadah membesar dari posisi surat ke ukuran penampil. */
  useLayoutEffect(() => {
    if (phase !== "open" || reduced || active === null) return;
    const content = contentRef.current;
    const letter = letters.current[active];
    if (!content || !letter) return;
    const from = letter.getBoundingClientRect();
    const to = content.getBoundingClientRect();
    content.animate(
      [
        {
          transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
        },
        { transform: "none" },
      ],
      { duration: 460, easing: EASE }
    );
    content.querySelector<HTMLElement>("[data-inner]")?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], {
      duration: 460,
      easing: "linear",
    });
  }, [phase, reduced, active]);

  const cert = active !== null ? certificates[active] : null;

  return (
    <>
      <Board id="certs" beat="certs" as="header" className="w-[200px]">
        <h2 id="sertifikat-judul" data-ink="sign" data-tilt="-2.5" className="font-crayon flex h-[62px] items-center justify-center text-[34px] leading-none">
          <Kid text="Sertifikat" />
        </h2>
      </Board>

      <ul aria-labelledby="sertifikat-judul" className="contents">
        {certificates.map((item, i) => (
          <li key={item.file} className="contents">
            <Envelope
              cert={item}
              index={i}
              onOpen={() => open(i)}
              buttonRef={(el) => {
                buttons.current[i] = el;
              }}
              letterRef={(el) => {
                letters.current[i] = el;
              }}
            />
          </li>
        ))}
      </ul>

      <DialogPrimitive.Root open={phase === "open" || phase === "closing"} onOpenChange={(next) => !next && close()}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay
            className="cert-overlay fixed inset-0 z-[70] bg-[#2b2724]/45 transition-opacity duration-300"
            style={{ opacity: phase === "closing" ? 0 : 1 }}
          />
          <DialogPrimitive.Content
            ref={contentRef}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              contentRef.current?.focus({ preventScroll: true });
            }}
            onCloseAutoFocus={(event) => {
              /* Fokus kembali ke amplop yang tadi dibuka, tanpa menggeser kamera. */
              event.preventDefault();
              const index = returnTo.current;
              if (index !== null) buttons.current[index]?.focus({ preventScroll: true });
            }}
            className="fixed inset-x-3 inset-y-0 z-[71] m-auto h-fit max-h-[calc(100dvh-2rem)] origin-top-left overflow-y-auto overscroll-contain p-1 outline-none sm:inset-x-[max(24px,calc(50vw-440px))]"
          >
            {cert ? (
              <InkSurface backed className="theme-sketch bg-transparent">
                <div data-ink="paper" data-color="#fffdf6" className="absolute inset-0" />
                <div data-inner className="relative px-5 pt-5 pb-6 sm:px-8 sm:pt-6">
                  <DialogPrimitive.Title className="font-crayon text-[26px] leading-[1.1] sm:text-[32px]">
                    <Kid text={cert.title} />
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-1 text-[18px] leading-6 text-[#5d5650]">
                    {cert.issuer}, {cert.date}
                  </DialogPrimitive.Description>
                  {/* Halaman pertama PDF sebagai gambar: penampil PDF bawaan tidak jalan di banyak ponsel dan menelan tombol Escape. */}
                  <div data-ink="picture" className="mx-auto mt-4 aspect-[1600/1131] max-h-[58dvh] max-w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cert.file.replace(/\.pdf$/, ".webp")} alt={`Sertifikat ${cert.title} dari ${cert.issuer}, ${cert.date}`} width={1600} height={1131} className="h-full w-full opacity-0" />
                  </div>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-5">
                    <DialogPrimitive.Close data-ink="button" data-soft className={btn}>
                      Tutup
                    </DialogPrimitive.Close>
                    <a href={cert.file} target="_blank" rel="noopener noreferrer" data-ink="button" className={btn}>
                      Buka PDF
                    </a>
                  </div>
                </div>
              </InkSurface>
            ) : null}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
