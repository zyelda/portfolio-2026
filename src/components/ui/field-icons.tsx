import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

/*
  Ikon digambar tangan di sini karena set ikon UI generik (Lucide dan
  sejenisnya) memakai bahasa visual yang sama dengan dasbor SaaS. Garis di
  bawah sengaja sedikit miring dan tidak simetris supaya terbaca sebagai cap
  katalog, bukan tombol aplikasi. Setiap ikon punya satu tugas nyata:
  - Envelope: menandai jalur email utama tanpa mengulang kata "email".
  - Speech: membedakan WhatsApp (pesan langsung) dari email.
  - Branch: menandai repositori GitHub, bukan sekadar tautan sosial.
  - Card: menandai konteks profesional LinkedIn.
  - Compass: menghubungkan lokasi dengan tema catatan lapangan.
  - Document: menandai PDF yang bisa dibuka, bukan gambar.
  - Arrow: satu-satunya penanda arah keluar, hanya pada tautan eksternal.
  - Seal: cap nomor plat, pengganti bullet dekoratif.
*/

type IconProps = SVGProps<SVGSVGElement> & {
  label?: string;
};

function IconBase({ label, className, children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      className={cn("h-5 w-5 shrink-0", className)}
      {...props}
    >
      {label ? <title>{label}</title> : null}
      {children}
    </svg>
  );
}

/* Jalur email utama. */
export function EnvelopeIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3.2 6.4 L12.1 5.9 L20.8 6.6 L20.5 17.5 L3.6 17.8 Z" />
      <path d="M3.4 6.7 L12 13.2 L20.6 6.8" />
      <path d="M3.6 17.4 L9.4 12.4 M20.4 17.3 L14.6 12.3" opacity=".55" />
    </IconBase>
  );
}

/* Pesan langsung, dipakai untuk WhatsApp. */
export function SpeechIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 5.4 C8.9 4.8 15.6 4.9 20 5.5 L19.8 14.9 C16.4 15.5 12.8 15.4 9.4 15.1 L4.4 18.6 L4.2 13.7 Z" />
      <path d="M8.2 9.1 L8.2 9.2 M12 9 L12 9.1 M15.8 9 L15.8 9.1" strokeWidth="2.4" />
    </IconBase>
  );
}

/* Repositori kode, dipakai untuk GitHub. */
export function BranchIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="7" cy="5.4" r="2.1" />
      <circle cx="7" cy="18.3" r="2.1" />
      <circle cx="17" cy="9.3" r="2.1" />
      <path d="M7 7.7 L7 13.9 C7 15.3 8 16 9.4 16 L12 16 C14 16 15.2 15.2 15.2 13.4 L15.2 11.7" />
      <path d="M8.9 5.4 L14.7 5.4 L14.7 7.4" opacity=".55" />
    </IconBase>
  );
}

/* Konteks profesional, dipakai untuk LinkedIn. */
export function CardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3.4 7.1 L20.7 6.8 L20.4 17.2 L3.7 17.5 Z" />
      <path d="M7.1 10.2 L7.1 10.3 M7.1 12.2 L7.1 15.1 M11 15.1 L11 11.6 C11 10.5 12.9 10.4 12.9 11.6 L12.9 15.1 M11 10.3 L11 10.4" />
      <path d="M16.3 11.2 L18.9 11.1" opacity=".55" />
    </IconBase>
  );
}

/* Basis operasi, dipakai untuk Mataram. */
export function CompassIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3.4 C16.9 3.3 20.6 7.4 20.5 12.1 C20.4 16.8 16.5 20.6 11.9 20.5 C7.3 20.4 3.5 16.6 3.6 12 C3.7 7.4 7.4 3.5 12 3.4 Z" />
      <path d="M9.1 9.2 L14.9 9.1 L12.1 15.6 L14.8 14.9 L9.2 14.8 L12 8.4 Z" opacity=".7" />
      <path d="M12 1.6 L12 3 M12 21 L12 22.4" opacity=".45" />
    </IconBase>
  );
}

/* Dokumen PDF, dipakai di daftar sertifikat. */
export function DocumentIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 3.6 L14.2 3.4 L18.2 7.4 L18 20.4 L6.2 20.2 Z" />
      <path d="M14.1 3.6 L14 7.5 L18 7.4" />
      <path d="M8.8 11.4 L15.2 11.3 M8.8 14.4 L13.4 14.3 M8.8 17.2 L11.4 17.1" opacity=".6" />
    </IconBase>
  );
}

/* Arah keluar, hanya untuk tautan eksternal. */
export function ArrowIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4.2 18.9 C7.7 15.6 12.4 11 16.6 7.1" />
      <path d="M9.4 6.5 L17 6.2 L17.1 13.8" />
    </IconBase>
  );
}

/* Basis data, dipakai sebagai penanda SQL yang tidak punya logo resmi. */
export function DatabaseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <ellipse cx="12" cy="5.6" rx="7.4" ry="2.8" />
      <path d="M4.6 5.8 L4.9 17.5 C4.9 19.1 8.1 20.2 12 20.2 C15.9 20.2 19.1 19.1 19.1 17.5 L19.4 5.8" />
      <path d="M4.8 11.4 C6.6 12.7 9.2 13.2 12 13.2 C14.8 13.2 17.4 12.7 19.2 11.4" opacity=".6" />
    </IconBase>
  );
}

/* Cap nomor plat, pengganti bullet dekoratif. */
export function SealIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3.5 L13.6 7.1 L17.4 6.4 L16.5 10.2 L20.2 12 L16.6 13.7 L17.4 17.5 L13.6 16.7 L12 20.4 L10.4 16.7 L6.6 17.4 L7.4 13.6 L3.7 11.9 L7.4 10.2 L6.6 6.4 L10.4 7.1 Z" />
      <path d="M10.2 12.1 L11.8 13.6 L14.2 10.6" strokeWidth="1.8" />
    </IconBase>
  );
}
