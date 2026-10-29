import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { readHiddenIds } from "@/lib/site-store";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { MAX_GUESTBOOK_LENGTH, parseText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";

/*
  Insert buku tamu berjalan di server dengan kunci service role. Kunci itu
  tidak pernah dikirim ke peramban. Kalau kunci belum diisi, route menolak
  menulis daripada diam-diam jatuh ke kunci anon dan gagal karena RLS.
*/
function getReadClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;

  try {
    return createClient(url, key, {
      auth: { persistSession: false },
    });
  } catch {
    return null;
  }
}

function getWriteClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) return null;

  try {
    return createClient(url, key, {
      auth: { persistSession: false },
    });
  } catch {
    return null;
  }
}

const NOTE_LIMIT = 12;

/*
  Pesan yang disembunyikan admin tidak boleh muncul di dinding. Karena
  penyaringan dilakukan setelah baca, ambil lebih banyak baris supaya dinding
  tetap terisi walau beberapa catatan teratas sedang disembunyikan.
*/
const SCAN_LIMIT = NOTE_LIMIT * 3;

/*
  Dinding buku tamu hanya membaca catatan yang masuk setelah fitur ini rilis.
  Pesan lama di tabel yang sama tetap tersimpan untuk pemilik situs dan tidak
  ikut tampil ke publik.
*/
const PUBLIC_SINCE = "2026-10-29T00:00:00.000Z";

export async function GET() {
  const supabase = getReadClient();
  if (!supabase) {
    return jsonError(500, "Buku tamu belum terhubung ke database.");
  }

  const readNotes = () =>
    supabase
      .from("anonymous_messages")
      .select("id, message, created_at")
      .gte("created_at", PUBLIC_SINCE)
      .order("created_at", { ascending: false })
      .limit(SCAN_LIMIT);

  try {
    // Satu percobaan ulang menutup koneksi TLS yang putus sebelum request
    // pertama selesai. Membaca ulang aman karena tidak menulis apa pun.
    let result = await readNotes();
    if (result.error) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      result = await readNotes();
    }

    const { data, error } = result;

    if (error) {
      console.error("Supabase read error:", error);
      return jsonError(500, "Catatan belum bisa dimuat.");
    }

    const hidden = await readHiddenIds(supabase);

    return NextResponse.json(
      {
        notes: (data ?? [])
          .filter((note) => !hidden.has(String(note.id)))
          .slice(0, NOTE_LIMIT),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return jsonError(500, "Server Error");
  }
}

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const limit = rateLimit("guestbook", req, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak catatan. Tunggu beberapa menit." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter) },
      }
    );
  }

  const supabase = getWriteClient();
  if (!supabase) {
    return jsonError(503, "Buku tamu belum siap menerima catatan.");
  }

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const message = parseText(
    parsed.body.message,
    MAX_GUESTBOOK_LENGTH,
    "Pesan"
  );
  if (!message.ok) return jsonError(400, message.error);

  try {
    const { data, error } = await supabase
      .from("anonymous_messages")
      .insert([{ message: message.value }])
      .select("id, message, created_at")
      .single();

    if (error) {
      console.error("Supabase Error:", error);
      return jsonError(500, "Pesan gagal disimpan.");
    }

    return NextResponse.json(
      { success: true, note: data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return jsonError(500, "Server Error");
  }
}
