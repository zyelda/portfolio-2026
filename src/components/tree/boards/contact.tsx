"use client";

import { useRef, useState } from "react";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Board } from "../board";
import { Kid } from "../kid";
import { Underline } from "../sketch-bits";
import { btn, inkLink } from "../ui";

const WHATSAPP = "https://wa.me/6285237949283";
const PHONE = "+62 852-3794-9283";

function Copyable({ id, label, text, copied, onCopy }: { id: string; label: string; text: string; copied: string | null; onCopy: (id: string, text: string) => void }) {
  return (
    <div>
      <p className="text-[19px] leading-6 text-[#5d5650]">{label}</p>
      <div className="flex h-14 items-center justify-between gap-3">
        {/* Schoolbell, bukan huruf krayon: "z" di huruf krayon terbaca seperti angka 3. */}
        <span className="text-[25px] leading-none select-all">{text}</span>
        <button type="button" onClick={() => onCopy(id, text)} aria-label={`Salin ${label}`} className={`${inkLink} min-h-14 min-w-14 shrink-0 justify-center px-1 text-[20px]`}>
          {copied === id ? "Tersalin" : copied === `${id}-gagal` ? "Gagal" : "Salin"}
          <Underline />
        </button>
      </div>
    </div>
  );
}

/*
  Surat di dalam amplop yang diambil anak dari kotak pos. Engine membuka
  amplopnya sesuai gulir dan menulis --late (0..1); isi surat dan tombolnya
  baru terlihat setelah surat keluar. Tombol ada di kantong amplop.
*/
export function ContactBoard() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setCopied(`${id}-gagal`);
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2400);
  };

  return (
    <Board id="contact" beat="contact" as="section" labelledBy="kontak-judul" className="h-[590px] w-[460px]">
      <div data-ink="envelope" data-letter="322" className="absolute inset-x-0 bottom-0 h-[272px]" />
      <div data-late className="absolute inset-x-[52px] top-[48px]" style={{ opacity: "var(--late, 0)" }}>
        <h2 id="kontak-judul" className="font-crayon text-[42px] leading-[48px]">
          <Kid text="Kontak" />
        </h2>
        <div className="mt-3 flex flex-col gap-1">
          <Copyable id="email" label="Email" text={CONTACT_EMAIL} copied={copied} onCopy={copy} />
          <Copyable id="wa" label="WhatsApp" text={PHONE} copied={copied} onCopy={copy} />
        </div>
        <p aria-live="polite" className="sr-only">
          {copied && !copied.endsWith("gagal") ? "Tersalin." : copied ? "Gagal menyalin." : ""}
        </p>
      </div>
      <div data-late className="absolute inset-x-0 bottom-[24px] flex justify-center gap-4" style={{ opacity: "var(--late, 0)" }}>
        <a href={mailtoHref("Halo Toriq")} data-ink="button" data-tilt="-2" className={cn(btn, "min-h-14 px-5")}>
          Kirim email
        </a>
        <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" data-ink="button" data-color="#93c83e" data-base="#e4f2c4" data-tilt="1.6" className={cn(btn, "min-h-14 px-5")}>
          Chat WhatsApp
        </a>
      </div>
    </Board>
  );
}
