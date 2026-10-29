import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
  Klien server memakai kunci service role supaya panel admin tidak bergantung
  pada kebijakan RLS yang bisa saja belum dipasang. Setiap route admin tetap
  memverifikasi token pengguna dan daftar email admin lebih dulu, jadi kunci
  ini tidak pernah dipercaya begitu saja.
*/

let cached: SupabaseClient | null = null;

export function getServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return cached;
}

export function missingSupabase() {
  return {
    error: "Supabase belum dikonfigurasi di server.",
    status: 500,
  } as const;
}

/*
  Daftar email admin dibaca dari env, bukan dari database. Kalau daftar kosong,
  akses ditolak semua (fail closed) supaya salah konfigurasi tidak membuka
  panel moderasi untuk akun mana pun.
*/
function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

type Guard =
  | { client: SupabaseClient; user: { id: string; email?: string } }
  | { error: string; status: number };

export async function requireAdmin(req: Request): Promise<Guard> {
  const client = getServiceClient();
  if (!client) return missingSupabase();

  const header = req.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";

  if (!token) {
    return { error: "Sesi admin tidak ditemukan. Masuk ulang.", status: 401 };
  }

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    return {
      error: "Sesi admin tidak valid atau kedaluwarsa. Masuk ulang.",
      status: 401,
    };
  }

  const allowed = adminEmails();
  if (!allowed.length) {
    return {
      error: "ADMIN_EMAILS belum diisi di server. Akses admin ditutup.",
      status: 503,
    };
  }

  const email = data.user.email?.toLowerCase() ?? "";
  const role = String(data.user.app_metadata?.role ?? "").toLowerCase();
  const isAdmin = role === "admin" || allowed.includes(email);

  if (!isAdmin) {
    return { error: "Akun ini tidak punya akses admin.", status: 403 };
  }

  return { client, user: { id: data.user.id, email: data.user.email } };
}
