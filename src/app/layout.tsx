import type { Metadata, Viewport } from "next";
import { Gochi_Hand, Schoolbell } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

/*
  Dua huruf tulisan tangan anak: Gochi Hand yang tebal dan goyah untuk judul
  dan tombol, Schoolbell yang lebih tipis untuk kalimat. Keduanya dipilih
  karena garisnya setebal krayon dan pensil di gambar, jadi tulisan dan
  gambar terlihat dibuat oleh tangan yang sama.
*/
const crayon = Gochi_Hand({ weight: "400", subsets: ["latin"], variable: "--font-gochi", display: "swap" });
const pencil = Schoolbell({ weight: "400", subsets: ["latin"], variable: "--font-schoolbell", display: "swap" });

/*
  Alamat kanonis dipakai metadata sosial dan canonical. Di Vercel, env ini
  tidak wajib karena domain produksi sudah menjadi nilai cadangan.
*/
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://zoelmatoriq.vercel.app";

const siteTitle = "Aditias Zulmatoriq";
const siteDescription =
  "Saya Aditias Zulmatoriq, software engineer dari Mataram. Saya membangun aplikasi web, mulai dari database sampai tampilan.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: "%s | Aditias Zulmatoriq",
  },
  description: siteDescription,
  applicationName: "Aditias Zulmatoriq",
  authors: [{ name: "Aditias Zulmatoriq", url: siteUrl }],
  creator: "Aditias Zulmatoriq",
  keywords: [
    "Aditias Zulmatoriq",
    "software engineer",
    "web developer",
    "Next.js",
    "React",
    "Mataram",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Aditias Zulmatoriq",
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={cn(crayon.variable, pencil.variable)}>
      <body className="min-h-screen bg-white text-[#2b2724] antialiased">{children}</body>
    </html>
  );
}
