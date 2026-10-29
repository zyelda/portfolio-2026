import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kotak masuk | Aditias Zulmatoriq",
  description: "Halaman pemilik situs untuk membaca pesan anonim.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
