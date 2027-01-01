import QRCode from "qrcode";
import type { Isi } from "@/lib/isi/skema";

/* QR di balik kartu berisi kontak vCard, digambar ulang setiap kontaknya berubah. */
export async function qrKontak({ profil, kontak }: Isi) {
  const aman = (s: string) => s.replace(/([\\;,])/g, "\\$1");
  const [depan, ...sisa] = profil.nama.split(" ");
  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${aman(sisa.join(" "))};${aman(depan)}`,
    `FN:${aman(profil.nama)}`,
    `TITLE:${aman(profil.peran.en || profil.peran.id)}`,
    `TEL:${kontak.telepon.replace(/[^\d+]/g, "")}`,
    `EMAIL:${kontak.email}`,
    "END:VCARD",
  ].join("\n");
  const svg = await QRCode.toString(vcard, { type: "svg", errorCorrectionLevel: "L", margin: 2, color: { dark: "#17191c", light: "#f2f4f5" } });
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
