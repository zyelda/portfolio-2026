import { NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase-server";
import { readGalleryItems } from "@/lib/site-store";

export const dynamic = "force-dynamic";

/*
  Galeri publik hanya membaca. Isinya lima slot tetap; slot kosong tetap
  dikirim supaya bingkai polaroid di halaman tidak berubah jumlah saat admin
  menambah atau menghapus media.
*/
export async function GET() {
  const client = getServiceClient();

  if (!client) {
    return NextResponse.json({ slots: [] }, { status: 200 });
  }

  try {
    const slots = await readGalleryItems(client);
    return NextResponse.json(
      { slots },
      {
        headers: {
          /*
            Admin bisa mengganti isi slot kapan saja. Cache bersama akan
            membuat perubahan itu tertinggal sampai setengah menit, jadi
            galeri selalu dibaca segar; muatannya kecil.
          */
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Galeri belum bisa dimuat." },
      { status: 500 }
    );
  }
}
