import { upload } from "@vercel/blob/client";

/*
  Berkas dikirim langsung dari peramban ke Vercel Blob. Server hanya
  menerbitkan token unggah lalu memeriksa hasilnya, karena fungsi Vercel
  menolak badan permintaan di atas 4,5 MB.
*/

export const MAKS_BERKAS = 15 * 1024 * 1024;
const SISI_TERPANJANG = 1800;

async function keWebp(kanvas: HTMLCanvasElement, nama: string) {
  const blob = await new Promise<Blob | null>((selesai) => kanvas.toBlob(selesai, "image/webp", 0.84));
  if (!blob) throw new Error("Gambar gagal diolah di peramban ini.");
  return new File([blob], `${nama.replace(/\.\w+$/, "")}.webp`, { type: blob.type });
}

export async function siapkanGambar(file: File) {
  const gambar = await createImageBitmap(file).catch(() => null);
  if (!gambar) throw new Error("Gambar tidak terbaca. Pakai JPG, PNG, atau WebP.");
  const skala = Math.min(1, SISI_TERPANJANG / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  kanvas.getContext("2d")?.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  return keWebp(kanvas, file.name);
}

/* Halaman pertama PDF menjadi gambar pratinjau. Pustakanya hanya dimuat saat dibutuhkan. */
export async function gambarDariPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const tugas = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const halaman = await (await tugas.promise).getPage(1);
    const asli = halaman.getViewport({ scale: 1 });
    const viewport = halaman.getViewport({ scale: 1600 / Math.max(asli.width, asli.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await halaman.render({ canvas, viewport }).promise;
    return await keWebp(canvas, file.name);
  } finally {
    await tugas.destroy();
  }
}

export async function unggah(folder: string, file: File) {
  const nama = file.name.toLowerCase().replace(/[^\w.-]+/g, "-").slice(-60);
  const hasil = await upload(`situs/${folder}/${nama}`, file, { access: "public", handleUploadUrl: "/api/admin/upload", contentType: file.type || undefined });
  return hasil.url;
}
