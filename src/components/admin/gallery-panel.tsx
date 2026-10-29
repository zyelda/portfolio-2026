"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GALLERY_SLOTS,
  MAX_GALLERY_DESCRIPTION,
  type GalleryItem,
} from "@/lib/gallery";
import { prepareImage, prepareVideo } from "@/lib/media-prep";

/*
  Lima kartu, satu per slot. Setiap kartu menyimpan berkas pilihannya sendiri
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

export function GalleryPanel({
  token,
  onUnauthorized,
}: {
  token: string;
  onUnauthorized: () => void;
}) {
  const [slots, setSlots] = useState<GalleryItem[]>([]);
  const [drafts, setDrafts] = useState<Record<number, SlotDraft>>({});
  const [view, setView] = useState<"loading" | "ready" | "error">("loading");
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
        headers: { Authorization: `Bearer ${token}` },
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
    } catch {
      setView("error");
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      for (const url of previews.current) URL.revokeObjectURL(url);
      previews.current = [];
    };
  }, []);

  const totals = useMemo(() => {
    const filled = slots.filter((slot) => slot.mediaUrl).length;
    return { filled, empty: GALLERY_SLOTS.length - filled };
  }, [slots]);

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

      const form = new FormData();
      form.set("slot", String(slot));
      form.set("description", draft.description);
      form.set("mediaType", mediaType);
      if (media) form.set("media", media);
      if (poster) form.set("poster", poster);

      const response = await fetch("/api/admin/gallery", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Slot gagal disimpan.");

      const saved = json?.slot as GalleryItem | undefined;
      if (!saved) throw new Error("Server tidak mengirim slot hasil simpan.");

      setSlots((current) =>
        current.map((row) => (row.slot === slot ? saved : row))
      );
      setDrafts((current) => ({
        ...current,
        [slot]: {
          ...defaults(saved),
          notice: {
            tone: "ok",
            text: media ? `Tersimpan (${humanSize(media.size)}).` : "Deskripsi tersimpan.",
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
          text: error instanceof Error ? error.message : "Slot gagal disimpan.",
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
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Slot gagal dikosongkan.");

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
          notice: { tone: "ok", text: "Slot dikosongkan." },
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
          text: error instanceof Error ? error.message : "Slot gagal dikosongkan.",
        },
      });
    }
  };

  return (
    <section aria-labelledby="admin-gallery-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-label text-[11px] text-ink-70">Bagian 01</p>
          <h2
            id="admin-gallery-title"
            className="mt-1 font-display text-[1.7rem] leading-tight font-semibold"
          >
            Galeri lima slot
          </h2>
          <p className="mt-2 max-w-[52ch] text-sm text-ink-70">
            Berkas dikecilkan di peramban sebelum diunggah. Gambar jadi WebP
            dengan sisi terpanjang 1600 px, video dibatasi 12 MB dan 15 detik.
          </p>
        </div>
        <p className="font-label text-[11px] text-ink-70">
          {String(totals.filled).padStart(2, "0")} terisi /{" "}
          {String(totals.empty).padStart(2, "0")} kosong
        </p>
      </div>

      {view === "loading" ? (
        <p className="mt-6 font-mono text-[13px] text-ink-70">Memuat slot.</p>
      ) : null}

      {view === "error" ? (
        <div className="mt-6 border-l-2 border-clay pl-3">
          <p className="text-sm text-clay">Slot galeri belum bisa dimuat.</p>
          <button
            type="button"
            onClick={load}
            className="press mt-3 inline-flex min-h-11 items-center border-2 border-ink bg-paper px-4 text-sm font-medium shadow-print-sm hover:bg-sun"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {view === "ready" ? (
        <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {GALLERY_SLOTS.map((slot) => {
            const item = slots.find((row) => row.slot === slot);
            const draft = drafts[slot] ?? defaults(item);
            const draftIsVideo = Boolean(
              draft.file?.type.startsWith("video/")
            );
            const videoSrc = draftIsVideo
              ? draft.previewUrl
              : !draft.file && item?.mediaType === "video"
                ? item.mediaUrl
                : null;
            const imageSrc = videoSrc
              ? null
              : draft.previewUrl ?? item?.mediaUrl ?? item?.posterUrl ?? null;

            return (
              <li
                key={slot}
                className="flex flex-col border-2 border-ink bg-paper-warm p-4 shadow-print-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-label text-[11px] text-ink-70">
                    Slot {String(slot).padStart(2, "0")}
                  </p>
                  <span
                    className={`font-label border px-1.5 py-0.5 text-[11px] ${
                      item?.mediaUrl ? "border-pine text-pine" : "border-ink/30 text-ink-70"
                    }`}
                  >
                    {item?.mediaUrl ? "Terisi" : "Kosong"}
                  </span>
                </div>

                <div className="relative mt-3 aspect-[4/5] overflow-hidden border border-ink/30 bg-paper">
                  {videoSrc ? (
                    <video
                      src={videoSrc}
                      poster={
                        draft.file ? undefined : item?.posterUrl ?? undefined
                      }
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      disablePictureInPicture
                      aria-label={`Pratinjau video slot ${slot}`}
                      className="h-full w-full object-cover grayscale-[0.15] sepia-[0.12]"
                    />
                  ) : imageSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageSrc}
                      alt={`Pratinjau slot ${slot}`}
                      className="h-full w-full object-cover grayscale-[0.15] sepia-[0.12]"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center px-3 text-center font-label text-[11px] text-ink-70">
                      Slot kosong
                    </span>
                  )}
                </div>

                <label className="mt-4 block font-label text-[11px] text-ink-70">
                  Berkas gambar atau video
                  <input
                    ref={(element) => {
                      inputs.current[slot] = element;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"
                    onChange={(event) =>
                      chooseFile(slot, event.target.files?.[0] ?? null)
                    }
                    className="mt-2 block w-full cursor-pointer border-2 border-ink/40 bg-paper px-2 py-2 font-sans text-[12px] text-ink file:mr-3 file:cursor-pointer file:border-2 file:border-ink file:bg-paper file:px-2 file:py-1 file:text-[11px] file:font-medium file:text-ink hover:file:bg-sun"
                  />
                </label>

                {draft.file ? (
                  <p className="mt-2 font-mono text-[11px] break-all text-ink-70">
                    {draft.file.name} / {humanSize(draft.file.size)}
                  </p>
                ) : null}

                <label className="mt-4 block font-label text-[11px] text-ink-70">
                  Deskripsi
                  <input
                    type="text"
                    value={draft.description}
                    maxLength={MAX_GALLERY_DESCRIPTION}
                    onChange={(event) => patch(slot, { description: event.target.value })}
                    placeholder="Satu keterangan singkat"
                    className="mt-2 h-10 w-full border-2 border-ink bg-paper px-2 font-sans text-[13px] tracking-normal normal-case text-ink placeholder:text-ink-70 focus-visible:ring-0"
                  />
                </label>
                <p className="mt-1 text-right font-mono text-[11px] text-ink-70 tnum">
                  {draft.description.length}/{MAX_GALLERY_DESCRIPTION}
                </p>

                <div className="mt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => save(slot)}
                    disabled={draft.busy}
                    className="press min-h-11 flex-1 border-2 border-ink bg-ink px-3 text-sm font-medium text-paper shadow-print-sm hover:bg-pine disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {draft.busy ? "Menyimpan" : "Simpan slot"}
                  </button>

                  {item?.mediaUrl ? (
                    confirmSlot === slot ? (
                      <span className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => clear(slot)}
                          disabled={draft.busy}
                          className="press min-h-11 border-2 border-clay bg-clay px-3 text-sm font-medium text-paper disabled:opacity-50"
                        >
                          Yakin
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmSlot(0)}
                          className="min-h-11 px-2 text-sm text-ink-70 underline underline-offset-4 hover:text-ink"
                        >
                          Batal
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmSlot(slot)}
                        className="press min-h-11 border-2 border-ink bg-paper px-3 text-sm font-medium text-ink shadow-print-sm hover:bg-clay hover:text-paper"
                      >
                        Kosongkan
                      </button>
                    )
                  ) : null}
                </div>

                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 min-h-5 text-[12px] leading-snug"
                >
                  {draft.notice ? (
                    <span
                      className={
                        draft.notice.tone === "ok" ? "text-pine" : "text-clay"
                      }
                    >
                      {draft.notice.text}
                    </span>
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
