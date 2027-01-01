import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "Halaman pemilik | Aditias Zulmatoriq",
  description: "Halaman pemilik situs untuk mengatur isi portofolio.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="admin">{children}</main>;
}
