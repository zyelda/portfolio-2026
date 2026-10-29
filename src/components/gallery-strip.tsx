"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { GALLERY_SLOTS, emptyGalleryItem, type GalleryItem } from "@/lib/gallery";

/*
  Lima bingkai polaroid di bawah WakaTime. Slot kosong tetap digambar supaya
  kolom kanan setinggi kolom Spotify sejak render pertama; tidak ada bingkai
  yang muncul dan menggeser isi setelah gambar selesai dimuat.
*/

/*
  Video berjalan sendiri tanpa kontrol. Atribut muted wajib supaya peramban
  mengizinkan autoplay; loop menjaga bingkai tetap hidup tanpa tombol.
  Saat pengunjung meminta gerak minimal, video dijeda dan poster yang tampil.
  Video juga dijeda saat keluar viewport supaya hero tidak mendekode klip
  yang tidak terlihat.
*/
function VideoFrame({
  src,
  poster,
  label,
}: {
  src: string;
  poster?: string | null;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      if (reduced.matches) {
        node.pause();
        return;
      }

      const rect = node.getBoundingClientRect();
      const visible = rect.bottom > 0 && rect.top < window.innerHeight;

      if (visible) void node.play().catch(() => {});
      else node.pause();
    };

    const observer = new IntersectionObserver(sync, { threshold: 0.1 });
    observer.observe(node);
    reduced.addEventListener("change", sync);
    sync();

    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster ?? undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      disablePictureInPicture
      aria-label={label}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

const TILT = [
  "-rotate-[1.6deg]",
  "rotate-[1.2deg]",
  "-rotate-[0.9deg]",
  "rotate-[1.5deg]",
  "-rotate-[1.1deg]",
];

const TAPE = ["bg-sun/60", "bg-sky/75", "bg-pine/25", "bg-clay/25", "bg-sage/70"];

export function GalleryStrip() {
  const [slots, setSlots] = useState<GalleryItem[]>(() =>
    GALLERY_SLOTS.map((slot) => emptyGalleryItem(slot))
  );
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;

    fetch("/api/gallery", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        if (!active || !Array.isArray(json?.slots)) return;
        setSlots(
          GALLERY_SLOTS.map(
            (slot) =>
              (json.slots as GalleryItem[]).find((row) => row.slot === slot) ??
              emptyGalleryItem(slot)
          )
        );
      })
      .catch(() => {
        /* Bingkai kosong sudah tampil; kegagalan tidak perlu dialog. */
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const filled = slots.filter((slot) => slot.mediaUrl).length;

  return (
    <div className="mt-7">
      <div className="flex items-baseline justify-between gap-3 border-t border-ink/25 pt-2.5">
        <p className="font-label text-[11px] text-ink-70">Mini Galeri</p>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {loaded ? `${filled} dari 5 bingkai terisi` : "Memuat galeri"}
      </p>

      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-2.5">
        {slots.map((item, index) => (
          <li
            key={item.slot}
            className={cn("min-w-0", index === 4 && "col-span-2 sm:col-span-1")}
          >
            <figure
              className={cn(
                "relative border border-ink/50 bg-paper-warm p-1.5 pb-0 shadow-print-sm",
                TILT[index % TILT.length]
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -top-1.5 left-1/2 z-10 h-3 w-9 -translate-x-1/2 rotate-[-2deg] border border-ink/10",
                  TAPE[index % TAPE.length]
                )}
              />

              <div className="photo-retro photo-grain relative aspect-[4/5] overflow-hidden bg-paper">
                {item.mediaUrl && item.mediaType === "image" ? (
                  /*
                    Berkas sudah dikecilkan ke WebP 1600 px di panel admin.
                    <img> dipakai langsung supaya pengoptimal gambar Next tidak
                    perlu mengambil ulang dari Supabase; di jaringan dengan
                    NAT64 permintaan itu ditolak dan bingkai tampil kosong.
                  */
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.mediaUrl}
                    alt={item.description || `Galeri slot ${item.slot}`}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : item.mediaUrl && item.mediaType === "video" ? (
                  <VideoFrame
                    src={item.mediaUrl}
                    poster={item.posterUrl}
                    label={
                      item.description || `galeri slot ${item.slot}`
                    }
                  />
                ) : (
                  <span className="flex h-full items-center justify-center px-1 text-center font-label text-[9px] leading-tight text-ink-70">
                    {loaded || index === 0
                      ? `Slot ${String(item.slot).padStart(2, "0")} kosong`
                      : ""}
                  </span>
                )}
              </div>

              <figcaption className="px-0.5 pt-1.5 pb-1">
                <span
                  className="line-clamp-2 block font-mono text-[10px] leading-snug break-words text-ink-70"
                  title={item.description || undefined}
                >
                  {item.description || `Slot ${String(item.slot).padStart(2, "0")}`}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}
