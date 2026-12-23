import { NextResponse } from "next/server";

/*
  Penjaga origin untuk permintaan yang mengubah data. Sesi admin disimpan di
  cookie SameSite=Strict, jadi ini lapisan kedua. Permintaan tanpa origin
  (curl, health check) tetap dilayani; tanpa cookie sesi, hak aksesnya sama
  dengan pengunjung biasa.
*/

function isSameOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site === "cross-site" || site === "same-site") return false;

  const origin = req.headers.get("origin");
  if (!origin) return true;

  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

export function guardOrigin(req: Request) {
  if (isSameOrigin(req)) return null;

  return NextResponse.json(
    { error: "Permintaan ditolak karena berasal dari origin lain." },
    { status: 403 }
  );
}
