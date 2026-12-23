import { NextResponse } from "next/server";
import { readGallery } from "@/lib/site-store";

export const dynamic = "force-dynamic";

/*
  Galeri publik hanya membaca. Lima slot selalu dikirim, termasuk yang
  kosong, supaya bingkai di halaman tidak berubah jumlah.
*/
export async function GET() {
  try {
    const slots = await readGallery();
    return NextResponse.json({ slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Gallery read error:", error);
    return NextResponse.json({ error: "Galeri belum bisa dimuat." }, { status: 500 });
  }
}
