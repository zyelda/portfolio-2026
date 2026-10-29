"use client";

import { useRef, useState } from "react";
import certsData from "@/data/certificates.json";
import { PlateHeader } from "@/components/ui/plate-header";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { DocumentIcon } from "@/components/ui/field-icons";

interface Certificate {
  title: string;
  issuer: string;
  date: string;
  credentialId: string;
  description: string;
  file: string;
}

export default function CertificateSection() {
  const [selected, setSelected] = useState<Certificate | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const certificates = certsData as Certificate[];

  return (
    <section
      id="certificates"
      className="paper-grain relative bg-paper py-[var(--space-section)]"
    >
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 md:px-8">
        <PlateHeader
          plate="Kredensial"
          title="Dokumen dan kredensial."
          standfirst="Empat kelas yang selesai, masing-masing dengan nomor kredensial dan PDF asli. Buka dokumennya kalau perlu diperiksa."
        />

        <ol className="border-t-2 border-ink">
          {certificates.map((cert, index) => (
            <li
              key={cert.credentialId}
              className="border-b border-ink/25 transition-colors hover:bg-paper-warm"
            >
              <div className="grid grid-cols-12 items-baseline gap-x-5 gap-y-5 px-1 py-9 md:gap-x-6 md:py-10">
                <p className="col-span-2 font-label text-[11px] text-ink-70 md:col-span-1">
                  {String(index + 1).padStart(2, "0")}
                </p>

                <div className="col-span-10 md:col-span-5">
                  <h3 className="font-display text-[clamp(1.35rem,2vw,1.6rem)] leading-snug font-semibold">
                    {cert.title}
                  </h3>
                  <p className="type-note mt-2 max-w-[46ch] text-ink-70">
                    {cert.issuer}
                  </p>
                </div>

                <div className="col-span-6 md:col-span-3">
                  <p className="font-label text-[11px] text-ink-70">Terbit</p>
                  <p className="mt-1.5 text-[15px] tnum">{cert.date}</p>
                  <p className="mt-2 font-label text-[11px] break-all text-ink-70">
                    ID {cert.credentialId}
                  </p>
                </div>

                <div className="col-span-6 md:col-span-3 md:text-right">
                  <button
                    type="button"
                    onClick={(event) => {
                      triggerRef.current = event.currentTarget;
                      setSelected(cert);
                    }}
                    className="press inline-flex min-h-11 items-center justify-center gap-2 border-2 border-ink bg-paper px-4 py-2 text-[15px] font-medium shadow-print-sm hover:bg-sun"
                  >
                    <DocumentIcon className="h-4 w-4" />
                    Buka PDF
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent
          onCloseAutoFocus={(event) => {
            if (!triggerRef.current) return;
            event.preventDefault();
            triggerRef.current.focus();
          }}
          className="flex h-[85vh] max-w-4xl flex-col gap-0 overflow-hidden border-2 border-ink bg-paper p-0 shadow-print-lg [&>button]:hidden"
        >
          <VisuallyHidden>
            <DialogTitle>{selected?.title ?? "Dokumen sertifikat"}</DialogTitle>
            <DialogDescription>
              Pratinjau PDF sertifikat. Tekan Escape untuk menutup dialog.
            </DialogDescription>
          </VisuallyHidden>

          <div className="flex items-center justify-between gap-4 border-b border-ink/25 bg-paper-warm px-5 py-4 md:px-6">
            <div className="min-w-0">
              <p className="font-label text-[11px] text-ink-70">
                Dokumen / PDF
              </p>
              <p className="mt-1 truncate text-[15px] font-medium">
                {selected?.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="press flex h-12 w-12 shrink-0 items-center justify-center border-2 border-ink bg-paper text-lg leading-none hover:bg-sun"
              aria-label="Tutup dokumen"
            >
              &times;
            </button>
          </div>

          <div className="relative flex-1 bg-sky/30">
            {selected ? (
              <iframe
                src={`${selected.file}#toolbar=0&navpanes=0`}
                className="hidden h-full w-full border-0 md:block"
                title={`Dokumen ${selected.title}`}
              />
            ) : null}

            <div className="flex h-full flex-col items-start justify-center gap-5 px-6 md:hidden">
              <p className="font-label text-[11px] text-ink-70">
                Pratinjau dokumen
              </p>
              <p className="type-detail text-ink">
                Pratinjau PDF tidak tersedia di layar kecil. Buka dokumennya di
                tab baru untuk membaca seluruh halaman.
              </p>
              {selected ? (
                <a
                  href={selected.file}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex min-h-11 items-center justify-center gap-2 border-2 border-ink bg-ink px-5 py-2 text-[15px] font-medium text-paper shadow-print-sm hover:bg-pine"
                >
                  <DocumentIcon className="h-4 w-4" />
                  Buka PDF di tab baru
                </a>
              ) : null}
            </div>
          </div>

          {selected ? (
            <div className="hidden border-t border-ink/25 bg-paper px-5 py-2 md:block">
              <a
                href={selected.file}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-underline inline-flex min-h-11 items-center gap-2 font-label text-[11px] text-ink"
              >
                <DocumentIcon className="h-4 w-4" />
                Buka di tab baru
              </a>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
