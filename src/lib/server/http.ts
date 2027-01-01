import { NextResponse } from "next/server";

/*
  Pembaca JSON dengan batas ukuran. Header content-length diperiksa lebih dulu
  supaya badan besar ditolak sebelum diuraikan, lalu tipe isi dipastikan JSON.
*/

const MAX_JSON_BYTES = 16 * 1024;

type JsonBody =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export function jsonError(status: number, error: string, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers });
}

export async function readJsonObject(req: Request, maxBytes = MAX_JSON_BYTES): Promise<JsonBody> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: jsonError(415, "Isi permintaan harus JSON."),
    };
  }

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) {
    return {
      ok: false,
      response: jsonError(413, "Isi permintaan terlalu besar."),
    };
  }

  const parsed = await req.json().catch(() => null);

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      response: jsonError(400, "Isi permintaan tidak terbaca."),
    };
  }

  return { ok: true, body: parsed as Record<string, unknown> };
}
