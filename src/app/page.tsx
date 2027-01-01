import type { Metadata } from "next";
import { Kode } from "@/components/situs/aktivitas";
import { Alat } from "@/components/situs/alat";
import { Bantuan } from "@/components/situs/bantuan";
import { IsiProvider, type RepoRingkas } from "@/components/situs/isi";
import { Jejak } from "@/components/situs/jejak";
import { Karya } from "@/components/situs/karya";
import { Latar } from "@/components/situs/latar";
import { Musik } from "@/components/situs/musik";
import { Pantau } from "@/components/situs/pantau";
import { Awal, Kenal, Lewati } from "@/components/situs/pembuka";
import { Kontak, Tanya } from "@/components/situs/penutup";
import { Sertifikat } from "@/components/situs/sertifikat";
import { Suasana } from "@/components/situs/suasana";
import { namaRepo } from "@/lib/isi/repo";
import type { Isi } from "@/lib/isi/skema";
import { kontribusi, semuaRepo } from "@/lib/server/github";
import { bacaIsiHalaman } from "@/lib/server/isi";
import { qrKontak } from "@/lib/server/qr";
import "./situs.css";

/* Disegarkan tiap jam, dan langsung setelah pemilik menyimpan perubahan di /admin. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { nama, peran, kalimat } = (await bacaIsiHalaman()).profil;
  const description = `${nama}, ${peran.id}. ${kalimat.id}`;
  return { title: { absolute: nama }, description, openGraph: { title: nama, description }, twitter: { title: nama, description } };
}

const tampil = <T extends { tampil: boolean }>(daftar: T[]) => daftar.filter((b) => b.tampil);

export default async function Home() {
  const catat = (error: unknown) => {
    console.warn("GitHub:", error instanceof Error ? error.message : error);
    return [];
  };
  const [semua, daftarRepo, hariKode] = await Promise.all([bacaIsiHalaman(), semuaRepo().catch(catat), kontribusi().catch(catat)]);
  const qr = await qrKontak(semua);
  const hari = new Date();
  const kini = hari.getUTCFullYear() + (hari.getUTCMonth() + hari.getUTCDate() / 31) / 12;

  /* Yang disembunyikan pemilik tidak ikut dikirim ke peramban. */
  const isi: Isi = {
    ...semua,
    profil: { ...semua.profil, catatan: "" },
    bantuan: tampil(semua.bantuan),
    /* Hanya proyek yang bisa dibuka pengunjung. */
    karya: tampil(semua.karya).filter((k) => k.situs),
    jejak: tampil(semua.jejak),
    alat: tampil(semua.alat),
    sertifikat: tampil(semua.sertifikat),
    pantau: [],
    pengetahuan: [],
  };
  const { bagian } = isi;

  const repo: Record<string, RepoRingkas> = {};
  for (const { kode } of isi.karya) {
    const nama = namaRepo(kode);
    const r = daftarRepo.find((x) => x.nama.toLowerCase() === nama?.toLowerCase());
    if (nama && r) repo[nama] = { bahasa: r.bahasa, commit: r.commit, diperbarui: r.diperbarui };
  }
  const bahasaRepo: Record<string, number> = {};
  for (const r of daftarRepo) for (const b of r.bahasa) bahasaRepo[b.nama] = (bahasaRepo[b.nama] ?? 0) + 1;
  const minggu: { w: number; n: number }[] = [];
  hariKode.forEach((h, i) => {
    if (i % 7 === 0) minggu.push({ w: Number(h.tanggal.slice(0, 4)) + (Number(h.tanggal.slice(5, 7)) - 1 + Number(h.tanggal.slice(8)) / 31) / 12, n: 0 });
    minggu[minggu.length - 1].n += h.jumlah;
  });

  return (
    <IsiProvider isi={isi} qr={qr} kini={kini} repo={repo} jumlahRepo={daftarRepo.length} bahasaRepo={bahasaRepo} minggu={minggu}>
      <div className="situs">
        <Lewati />
        <Suasana />
        <Latar />
        <main>
          <Awal />
          <Kenal />
          {bagian.bantuan && isi.bantuan.length ? <Bantuan /> : null}
          {bagian.karya && isi.karya.length ? <Karya /> : null}
          {bagian.pantau && semua.pantau.some((p) => p.tampil) ? <Pantau /> : null}
          {bagian.jejak ? <Jejak /> : null}
          {bagian.alat && isi.alat.length ? <Alat /> : null}
          {bagian.kode ? <Kode /> : null}
          {bagian.sertifikat ? <Sertifikat /> : null}
          {bagian.musik ? <Musik /> : null}
          {bagian.tanya ? <Tanya /> : null}
        </main>
        <Kontak />
      </div>
    </IsiProvider>
  );
}
