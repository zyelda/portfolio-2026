"use client";

import { useCallback, useEffect, useState } from "react";
import { Board } from "../board";
import { Kid } from "../kid";
import { setScene } from "../scene-store";
import { btn } from "../ui";

type Track = { title: string; artist: string; albumImageUrl: string | null; songUrl: string };
type Playback = {
  status: "playing" | "last-played" | "idle" | "unavailable";
  track: Track | null;
};

type View = { kind: "loading" } | { kind: "error" } | { kind: "ready"; data: Playback };

/*
  Awan pikiran anak di ayunan. Status "playing" juga dikirim ke gambar: anak
  memasang headset hanya saat lagu benar-benar diputar. Tombolnya digantung
  di dahan, di luar awan, supaya isi awan cukup judul dan penyanyinya.
*/
export function MusicBoard() {
  const [view, setView] = useState<View>({ kind: "loading" });

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/now-playing", { cache: "no-store", signal });
      if (!response.ok) throw new Error("now-playing");
      const data = (await response.json()) as Playback;
      if (data.status === "unavailable") throw new Error("unavailable");
      setView({ kind: "ready", data });
      setScene({ playing: data.status === "playing" });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setView({ kind: "error" });
      setScene({ playing: false });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const timer = setInterval(() => load(), 20_000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [load]);

  const data = view.kind === "ready" ? view.data : null;
  const playing = data?.status === "playing";
  const track = data?.track ?? null;
  const heading = playing ? "Sedang diputar" : track ? "Terakhir diputar" : "Musik";

  return (
    <>
      <Board id="music" beat="music" as="section" labelledBy="musik-judul" className="w-[330px]">
        <div data-ink="cloud" className="flex min-h-[196px] flex-col items-center justify-center px-12 py-11 text-center">
          <h2 id="musik-judul" className="text-[19px] leading-6 text-[#5d5650]">
            {heading}
          </h2>
          <div aria-live="polite" className="mt-1 flex items-center gap-3 text-left">
            {track ? (
              <>
                {track.albumImageUrl ? (
                  <span data-ink="picture" data-tilt="-4" className="block h-14 w-14 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={track.albumImageUrl} alt="" width={56} height={56} className="h-full w-full opacity-0" />
                  </span>
                ) : null}
                <span className="min-w-0">
                  <span className="font-crayon line-clamp-2 text-[25px] leading-[27px]">{track.title}</span>
                  <span className="line-clamp-1 text-[19px] leading-6">{track.artist}</span>
                </span>
              </>
            ) : (
              <p className="font-crayon text-center text-[25px] leading-[29px]">
                <Kid
                  text={view.kind === "loading" ? "Mencari lagu" : view.kind === "error" ? "Lagunya belum bisa dimuat" : "Belum ada lagu"}
                />
              </p>
            )}
          </div>
        </div>
      </Board>
      {track ? (
        <Board id="listen" beat="music" className="w-[200px]">
          <a href={track.songUrl} target="_blank" rel="noopener noreferrer" data-ink="sign" data-swing="1.4" data-pivot="0.5 0" className={`${btn} min-h-[54px] w-full`}>
            Dengarkan
            <span className="sr-only"> {track.title} (buka di tab baru)</span>
          </a>
        </Board>
      ) : null}
    </>
  );
}
