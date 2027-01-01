import type { Metadata, Viewport } from "next";
import { Gantari } from "next/font/google";
import "./globals.css";

/* Gantari dirancang di Indonesia; bentuknya tegas di ukuran besar dan tetap terbaca di ukuran kecil. */
const gantari = Gantari({ subsets: ["latin"], variable: "--font-gantari", display: "swap" });

/*
  Alamat kanonis dipakai metadata sosial dan canonical. Di Vercel, env ini
  tidak wajib karena domain produksi sudah menjadi nilai cadangan.
*/
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://zoelmatoriq.vercel.app";

const siteTitle = "Aditias Zulmatoriq";
const siteDescription =
  "Aditias Zulmatoriq (Toriq), desainer UI/UX dan web developer di Mataram, Lombok. Merancang web, lalu membangunnya.";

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
    "UI/UX designer",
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
  themeColor: "#17191c",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={gantari.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
