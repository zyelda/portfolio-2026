"use client";

import { useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/gallery";
import type { BeatId } from "../timeline";
import { Board } from "../board";
import { Kid } from "../kid";
import { setScene, useSceneValue } from "../scene-store";
import { Doodle } from "../sketch-bits";

const SLOTS = [1, 2, 3, 4, 5] as const;
const TILTS = [-3, 2.4, -1.6, 2.8, -2.2];
/* Slot yang belum berisi foto diisi gambar krayon, supaya jemurannya tidak kosong. */
const FILLERS = ["sun", "house", "cat", "flower", "tree"];

/* Video hanya diputar saat fotonya sedang disorot kamera, dan tidak sama sekali bila gerak dikurangi. */
function Video({ item, active }: { item: GalleryItem; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduced = useSceneValue("reduced");
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (active && !reduced) void node.play().catch(() => {});
    else node.pause();
  }, [active, reduced]);
  return (
    <video
      ref={ref}
      src={item.mediaUrl ?? undefined}
      poster={item.posterUrl ?? undefined}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={item.description || `Video galeri ${item.slot}`}
      className="h-full w-full object-cover opacity-0"
    />
  );
}

function Photo({ item, slot, empty }: { item: GalleryItem | null; slot: number; empty: boolean }) {
  const beat = `photo${slot}` as BeatId;
  const current = useSceneValue("beat");
  const label = item?.description?.trim();
  const caption = item?.mediaUrl ? label : empty && slot === 3 ? "Belum ada foto" : "";
  return (
    <Board id={beat} beat={beat} as="article" className="w-[320px]">
      <figure data-ink="photo" data-tilt={TILTS[slot - 1]} data-swing="1.6" data-pivot="0.5 0" className="relative px-4 pt-4 pb-3">
        <div data-ink={item?.mediaUrl ? "picture" : "box"} data-color="#fffdf6" className="relative h-[288px]">
          {item?.mediaUrl && item.mediaType === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.mediaUrl} alt={label || `Foto galeri ${slot}`} width={800} height={800} decoding="async" className="h-full w-full object-cover opacity-0" />
          ) : item?.mediaUrl && item.mediaType === "video" ? (
            <Video item={item} active={current === beat} />
          ) : (
            <Doodle name={FILLERS[slot - 1]} className="absolute inset-[44px]" />
          )}
        </div>
        <figcaption className="font-crayon mt-2 flex min-h-[44px] items-center justify-center text-center text-[25px] leading-[27px]">
          {caption ? <Kid text={caption} /> : null}
        </figcaption>
      </figure>
    </Board>
  );
}

/*
  Lima foto dijepit di jemuran antara dua dahan. Kamera hanya berhenti di
  foto yang sudah diunggah; kalau belum ada satu pun, ia berhenti sekali.
*/
export function GalleryBoards() {
  const [items, setItems] = useState<GalleryItem[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/gallery", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        const slots: GalleryItem[] = Array.isArray(json?.slots) ? json.slots : [];
        setItems(slots);
        setScene({ photoMask: slots.reduce((mask, s) => (s.mediaUrl ? mask | (1 << (s.slot - 1)) : mask), 0) });
      })
      .catch(() => setItems([]));
    return () => controller.abort();
  }, []);

  const empty = items !== null && !items.some((item) => item.mediaUrl);

  return (
    <section aria-labelledby="galeri-judul" className="contents">
      <h2 id="galeri-judul" className="sr-only">
        Galeri
      </h2>
      {SLOTS.map((slot) => (
        <Photo key={slot} slot={slot} empty={empty} item={items?.find((i) => i.slot === slot) ?? null} />
      ))}
    </section>
  );
}
