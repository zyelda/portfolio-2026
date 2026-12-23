import { NextResponse } from "next/server";
import {
  adminConfigured,
  checkPassword,
  createSessionValue,
  requireAdmin,
  sessionCookie,
} from "@/lib/server/admin-session";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";

export const dynamic = "force-dynamic";

/* Status sesi untuk halaman /admin. */
export async function GET(req: Request) {
  const guard = requireAdmin(req);
  return NextResponse.json(
    { signedIn: guard.ok, configured: adminConfigured() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const limit = rateLimit("admin-login", req, 6, 15 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Tunggu beberapa menit." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  if (!adminConfigured()) {
    return jsonError(503, "ADMIN_PASSWORD belum diisi di server.");
  }

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const password = typeof parsed.body.password === "string" ? parsed.body.password : "";
  if (!checkPassword(password)) {
    return jsonError(401, "Kata sandi salah.");
  }

  const response = NextResponse.json({ signedIn: true });
  response.headers.set("Set-Cookie", sessionCookie(createSessionValue()));
  return response;
}

export async function DELETE(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const response = NextResponse.json({ signedIn: false });
  response.headers.set("Set-Cookie", sessionCookie("", 0));
  return response;
}
