"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GALLERY_SLOTS,
  MAX_GALLERY_DESCRIPTION,
  type GalleryItem,
} from "@/lib/gallery";
import { upload } from "@vercel/blob/client";
import { prepareImage, prepareVideo } from "@/lib/media-prep";
import { Kid } from "@/components/tree/kid";
import { Doodle, Underline } from "@/components/tree/sketch-bits";
import { btn, inkLink } from "@/components/tree/ui";

const TILTS = [-1.6, 1.2, -0.8, 1.5, -1.2];
const FILLERS = ["sun", "house", "flower", "cat", "heart"];

/*
  Lima bingkai foto, sama seperti di jemuran halaman depan. Setiap bingkai menyimpan berkas pilihannya sendiri
  supaya admin bisa menyiapkan beberapa slot sebelum menekan simpan, dan
  setiap kartu punya status sendiri supaya kegagalan satu slot tidak
  mengaburkan slot lain.
*/

type SlotDraft = {
  description: string;
  file: File | null;
  previewUrl: string | null;
  busy: boolean;
  notice: { tone: "ok" | "error"; text: string } | null;
};

function humanSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function defaults(item: GalleryItem | undefined): SlotDraft {
  return {
    description: item?.description ?? "",
    file: null,
    previewUrl: null,
    busy: false,
    notice: null,
  };
}

/*
  Berkas dikirim langsung dari peramban ke Vercel Blob. Server hanya
  menerbitkan token unggah lalu memeriksa hasilnya, karena fungsi Vercel
  menolak badan permintaan di atas 4,5 MB.
*/
function extensionOf(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (/^(jpe?g|png|webp|avif|mp4|webm)$/.test(fromName)) return fromName;
  return file.type.split("/")[1] ?? "bin";
}

async function sendToBlob(slot: number, file: File, prefix: string) {
  const result = await upload(
    `gallery/slot-${slot}/${prefix}-${Date.now()}.${extensionOf(file)}`,
    file,
    {
      access: "public",
      handleUploadUrl: "/api/admin/upload",
      contentType: file.type || undefined,
    }
  );
  return result.url;
}

export function GalleryPanel({
  onUnauthorized,
}: {
  onUnauthorized: () => void;
}) {
  const [slots, setSlots] = useState<GalleryItem[]>([]);
  const [drafts, setDrafts] = useState<Record<number, SlotDraft>>({});
  const [view, setView] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [confirmSlot, setConfirmSlot] = useState(0);
  const inputs = useRef<Record<number, HTMLInputElement | null>>({});
  const previews = useRef<string[]>([]);

  const patch = useCallback((slot: number, next: Partial<SlotDraft>) => {
    setDrafts((current) => ({
      ...current,
      [slot]: { ...defaults(slots.find((row) => row.slot === slot)), ...current[slot], ...next },
    }));
  }, [slots]);

  const load = useCallback(async () => {
    setView("loading");

    try {
      const response = await fetch("/api/admin/gallery", {
        cache: "no-store",
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Galeri gagal dimuat.");

      const next = Array.isArray(json?.slots) ? (json.slots as GalleryItem[]) : [];
      setSlots(next);
      setDrafts(() => {
        const entries: Record<number, SlotDraft> = {};
        for (const slot of GALLERY_SLOTS) {
          entries[slot] = defaults(next.find((row) => row.slot === slot));
        }
        return entries;
      });
      setView("ready");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Galeri gagal dimuat.");
      setView("error");
    }
  }, [onUnauthorized]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      for (const url of previews.current) URL.revokeObjectURL(url);
      previews.current = [];
    };
  }, []);

  const filled = slots.filter((slot) => slot.mediaUrl).length;

  const chooseFile = (slot: number, file: File | null) => {
    const current = drafts[slot];
    if (current?.previewUrl) {
      URL.revokeObjectURL(current.previewUrl);
      previews.current = previews.current.filter((url) => url !== current.previewUrl);
    }

    if (!file) {
      patch(slot, { file: null, previewUrl: null, notice: null });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    previews.current.push(previewUrl);

    patch(slot, {
      file,
      previewUrl,
      notice: null,
    });
  };

  const save = async (slot: number) => {
    const draft = drafts[slot];
    if (!draft || draft.busy) return;

    if (!draft.file && !slots.find((row) => row.slot === slot)?.mediaUrl) {
      patch(slot, {
        notice: { tone: "error", text: "Pilih gambar atau video dulu." },
      });
      return;
    }

    patch(slot, { busy: true, notice: null });

    try {
      let media: File | null = null;
      let poster: File | undefined;
      let mediaType: "image" | "video" = "image";

      if (draft.file) {
        if (draft.file.type.startsWith("video/")) {
          mediaType = "video";
          const info = await prepareVideo(draft.file);
          media = draft.file;
          poster = info.poster;
        } else {
          mediaType = "image";
          media = await prepareImage(draft.file);
        }
      }

      const payload: Record<string, unknown> = {
        slot,
        description: draft.description,
      };

      if (media) {
        try {
          payload.mediaType = mediaType;
          payload.mediaUrl = await sendToBlob(slot, media, "media");
          payload.posterUrl = poster ? await sendToBlob(slot, poster, "poster") : null;
        } catch (error) {
          const text = error instanceof Error ? error.message : "";
          if (/401|sesi/i.test(text)) {
            onUnauthorized();
            return;
          }
          throw new Error(text ? `Unggah gagal. ${text}` : "Unggah ke penyimpanan gagal.");
        }
      }

      const response = await fetch("/api/admin/gallery", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Foto gagal disimpan.");

      const saved = json?.slot as GalleryItem | undefined;
      if (!saved) throw new Error("Server tidak mengirim hasil simpan.");

      setSlots((current) =>
        current.map((row) => (row.slot === slot ? saved : row))
      );
      setDrafts((current) => ({
        ...current,
        [slot]: {
          ...defaults(saved),
          notice: {
            tone: "ok",
            text: media ? `Tersimpan (${humanSize(media.size)}).` : "Keterangan tersimpan.",
          },
        },
      }));

      if (inputs.current[slot]) inputs.current[slot]!.value = "";

      if (draft.previewUrl) {
        URL.revokeObjectURL(draft.previewUrl);
        previews.current = previews.current.filter(
          (url) => url !== draft.previewUrl
        );
      }
    } catch (error) {
      patch(slot, {
        busy: false,
        notice: {
          tone: "error",
          text: error instanceof Error ? error.message : "Foto gagal disimpan.",
        },
      });
    }
  };

  const clear = async (slot: number) => {
    const draft = drafts[slot];
    patch(slot, { busy: true, notice: null });

    try {
      const response = await fetch(`/api/admin/gallery?slot=${slot}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Foto gagal dihapus.");

      setSlots((current) =>
        current.map((row) =>
          row.slot === slot
            ? { ...row, mediaType: null, mediaUrl: null, posterUrl: null, updatedAt: null }
            : row
        )
      );
      setDrafts((current) => ({
        ...current,
        [slot]: {
          ...defaults(undefined),
          notice: { tone: "ok", text: "Foto dihapus." },
        },
      }));
      setConfirmSlot(0);
      if (inputs.current[slot]) inputs.current[slot]!.value = "";

      if (draft?.previewUrl) {
        URL.revokeObjectURL(draft.previewUrl);
        previews.current = previews.current.filter(
          (url) => url !== draft.previewUrl
        );
      }
    } catch (error) {
      patch(slot, {
        busy: false,
        notice: {
          tone: "error",
          text: error instanceof Error ? error.message : "Foto gagal dihapus.",
        },
      });
    }
  };

  return (
    <section aria-labelledby="admin-gallery-title" className="mt-14">
      <h2 id="admin-gallery-title" className="font-crayon text-[40px] leading-[46px]">
        <Kid text="Galeri" />
      </h2>
      <p className="mt-2 max-w-[56ch] text-[20px] leading-7 text-[#5d5650]">
        {view === "ready" ? `${filled} dari ${GALLERY_SLOTS.length} foto terisi. ` : ""}
        Gambar dikecilkan otomatis. Video paling besar 12 MB dan 15 detik.
      </p>

      {view === "loading" ? (
        <p role="status" className="font-crayon mt-8 text-[24px]">
          Memuat foto
        </p>
      ) : null}

      {view === "error" ? (
        <div className="mt-8">
          <p role="alert" className="text-[20px] text-[#a3261f]">
            {loadError}
          </p>
          <button type="button" onClick={load} data-ink="button" className={`${btn} mt-4`}>
            Coba lagi
          </button>
        </div>
      ) : null}

      {view === "ready" ? (
        <ul className="mt-14 grid grid-cols-1 gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_SLOTS.map((slot) => {
            const item = slots.find((row) => row.slot === slot);
            const draft = drafts[slot] ?? defaults(item);
            const isVideo = draft.file ? draft.file.type.startsWith("video/") : item?.mediaType === "video";
            const source = draft.previewUrl ?? item?.mediaUrl ?? null;
            const changed = Boolean(draft.file) || draft.description !== (item?.description ?? "");

            return (
              <li key={slot} className="flex flex-col">
                <div data-ink="photo" data-tilt={TILTS[slot - 1]} className="relative px-4 pt-4 pb-4">
                  <div data-ink={source ? "picture" : "box"} data-color="#fffdf6" className="relative h-[250px]">
                    {source && isVideo ? (
                      <video
                        key={source}
                        src={source}
                        poster={draft.file ? undefined : (item?.posterUrl ?? undefined)}
                        muted
                        playsInline
                        preload="auto"
                        aria-label={`Video di bingkai ${slot}`}
                        className="h-full w-full object-cover opacity-0"
                      />
                    ) : source ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={source} alt={`Foto di bingkai ${slot}`} width={800} height={800} className="h-full w-full object-cover opacity-0" />
                    ) : (
                      <Doodle name={FILLERS[slot - 1]} className="absolute inset-0 m-auto h-[150px] w-[150px]" />
                    )}
                  </div>
                  <label htmlFor={`foto-${slot}`} className="mt-4 flex items-baseline justify-between gap-3 text-[18px] leading-6 text-[#5d5650]">
                    Keterangan foto {slot}
                    {draft.description.length > MAX_GALLERY_DESCRIPTION - 20 ? <span>sisa {MAX_GALLERY_DESCRIPTION - draft.description.length}</span> : null}
                  </label>
                  <div data-ink="lines" data-gap="42">
                    <input
                      id={`foto-${slot}`}
                      type="text"
                      value={draft.description}
                      maxLength={MAX_GALLERY_DESCRIPTION}
                      onChange={(event) => patch(slot, { description: event.target.value, notice: null })}
                      placeholder="Satu kalimat pendek"
                      className="block h-11 w-full bg-transparent px-1 text-[21px] placeholder:text-[#6a625b]"
                    />
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
                  <label data-ink="button" data-soft className={`${btn} px-5`}>
                    {source ? "Ganti" : "Pilih foto"}
                    <span className="sr-only"> untuk bingkai {slot}, gambar atau video</span>
                    <input
                      ref={(element) => {
                        inputs.current[slot] = element;
                      }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"
                      onChange={(event) => chooseFile(slot, event.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </label>
                  <button type="button" onClick={() => save(slot)} disabled={draft.busy || !changed} data-ink="button" className={`${btn} px-5`}>
                    {draft.busy ? "Menyimpan" : "Simpan"}
                    <span className="sr-only"> foto {slot}</span>
                  </button>
                  {item?.mediaUrl && confirmSlot !== slot ? (
                    <button type="button" onClick={() => setConfirmSlot(slot)} className={`${inkLink} px-1 text-[20px]`}>
                      Hapus
                      <span className="sr-only"> foto {slot}</span>
                      <Underline />
                    </button>
                  ) : null}
                </div>

                {confirmSlot === slot ? (
                  <div role="group" aria-label={`Hapus foto ${slot}`} className="mt-4 flex flex-wrap items-center justify-center gap-4">
                    <button type="button" onClick={() => clear(slot)} disabled={draft.busy} data-ink="button" data-color="#f0a59e" data-base="#fde6e3" className={`${btn} px-5`}>
                      Ya, hapus
                    </button>
                    <button type="button" onClick={() => setConfirmSlot(0)} className={`${inkLink} px-1 text-[20px]`}>
                      Batal
                      <Underline />
                    </button>
                  </div>
                ) : null}

                <p role="status" aria-live="polite" className="mt-3 min-h-6 text-center text-[18px] leading-6">
                  {draft.notice ? (
                    <span className={draft.notice.tone === "ok" ? "text-[#1f6b34]" : "text-[#a3261f]"}>{draft.notice.text}</span>
                  ) : draft.file ? (
                    <span className="text-[#5d5650]">Belum disimpan, {humanSize(draft.file.size)}</span>
                  ) : null}
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
