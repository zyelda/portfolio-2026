import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/*
  Login admin tanpa layanan auth pihak ketiga. Kata sandi ada di env
  (ADMIN_PASSWORD), sesi disimpan di cookie httpOnly yang ditandatangani
  HMAC. Mengganti ADMIN_PASSWORD otomatis membatalkan semua sesi lama karena
  kunci tanda tangan diturunkan darinya bila ADMIN_SESSION_SECRET kosong.
*/

const SESSION_COOKIE = "admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function password() {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

function secret() {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) return explicit;
  const pass = password();
  return pass ? createHash("sha256").update(`session:${pass}`).digest("hex") : "";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

export function adminConfigured() {
  return password().length >= 8;
}

export function checkPassword(candidate: string) {
  if (!adminConfigured()) return false;
  return safeEqual(candidate, password());
}

export function createSessionValue() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `v1.${expires}`;
  return `${payload}.${sign(payload)}`;
}

function verifySessionValue(value: string | undefined | null) {
  if (!value || !adminConfigured()) return false;

  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;

  const expires = Number(parts[1]);
  if (!Number.isFinite(expires) || expires < Date.now() / 1000) return false;

  return safeEqual(parts[2], sign(`${parts[0]}.${parts[1]}`));
}

function readCookie(req: Request, name: string) {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function sessionCookie(value: string, maxAge = SESSION_TTL_SECONDS) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

type Guard = { ok: true } | { ok: false; error: string; status: number };

export function requireAdmin(req: Request): Guard {
  if (!adminConfigured()) {
    return {
      ok: false,
      error: "ADMIN_PASSWORD belum diisi di server (minimal 8 karakter). Akses admin ditutup.",
      status: 503,
    };
  }

  if (!verifySessionValue(readCookie(req, SESSION_COOKIE))) {
    return { ok: false, error: "Sesi admin tidak valid atau kedaluwarsa. Masuk ulang.", status: 401 };
  }

  return { ok: true };
}
