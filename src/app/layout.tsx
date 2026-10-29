import type { Metadata, Viewport } from "next";
import { Caveat, Courier_Prime, Fraunces, Libre_Franklin } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["SOFT", "WONK", "opsz"],
  display: "swap",
});

const libreFranklin = Libre_Franklin({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier",
  display: "swap",
});

/*
  Hanya untuk isi tempelan buku tamu. Dimuat tanpa preload supaya tidak
  bersaing dengan font judul di layar pertama.
*/
const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-hand",
  display: "swap",
  preload: false,
});

/*
  Alamat kanonis dipakai metadata sosial dan canonical. Di Vercel, env ini
  tidak wajib karena domain produksi sudah menjadi nilai cadangan.
*/
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://zoelmatoriq.vercel.app";

const siteTitle = "Aditias Zulmatoriq | Software Engineer";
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
  themeColor: "#f4ecdc",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body
        className={cn(
          "min-h-screen bg-paper font-sans text-ink antialiased",
          fraunces.variable,
          libreFranklin.variable,
          courierPrime.variable,
          caveat.variable
        )}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:border-2 focus:border-ink focus:bg-paper focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-ink focus:shadow-print-sm"
        >
          Lewati ke konten
        </a>
        <main id="main" className="relative flex min-h-screen flex-col">{children}</main>
      </body>
    </html>
  );
}
