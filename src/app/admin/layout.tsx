import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Halaman pemilik | Aditias Zulmatoriq",
  description: "Halaman pemilik situs untuk mengatur galeri dan catatan pengunjung.",
  robots: {
    index: false,
    follow: false,
  },
};

/* Kertas, huruf, dan krayonnya sama dengan halaman depan. */
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="theme-sketch min-h-dvh overflow-x-clip">{children}</main>;
}
