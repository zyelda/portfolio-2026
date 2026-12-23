import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { requireAdmin } from "@/lib/server/admin-session";
import { ALLOWED_UPLOAD_TYPES, hasBlobStore } from "@/lib/server/blob";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError } from "@/lib/server/http";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "@/lib/gallery";

export const dynamic = "force-dynamic";

/*
  Menerbitkan token unggah sekali pakai untuk Vercel Blob. Berkasnya sendiri
  tidak lewat server ini. Token hanya diberikan ke sesi admin, dibatasi ke
  folder gallery/slot-N/, tipe media yang diizinkan, dan ukuran maksimum.
*/
export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const guard = requireAdmin(req);
  if (!guard.ok) return jsonError(guard.status, guard.error);

  if (!hasBlobStore()) {
    return jsonError(503, "BLOB_READ_WRITE_TOKEN belum diisi di server.");
  }

  const body = (await req.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) return jsonError(400, "Permintaan unggah tidak terbaca.");

  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^gallery\/slot-[1-5]\/[\w.-]+$/.test(pathname)) {
          throw new Error("Lokasi berkas tidak diizinkan.");
        }
        return {
          allowedContentTypes: ALLOWED_UPLOAD_TYPES,
          maximumSizeInBytes: Math.max(MAX_IMAGE_BYTES, MAX_VIDEO_BYTES),
          addRandomSuffix: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(400, error instanceof Error ? error.message : "Token unggah gagal dibuat.");
  }
}
