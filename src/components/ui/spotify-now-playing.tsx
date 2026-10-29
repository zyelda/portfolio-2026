"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowIcon } from "@/components/ui/field-icons";
import { SpotifyMark } from "@/components/ui/brand-icons";

type Track = {
  title: string;
  artist: string;
  album?: string;
  albumImageUrl?: string | null;
  songUrl?: string | null;
  progressMs?: number;
  durationMs?: number;
};

type RecentTrack = Track & {
  playedAt?: string;
};

type Playback = {
  status: "playing" | "last-played" | "idle" | "unavailable";
  track?: Track;
  source?: "spotify" | "lastfm";
  playedAt?: string;
  recent?: RecentTrack[];
};

type ViewState = "loading" | "ready" | "error";

const SOURCE_LABEL: Record<string, string> = {
  spotify: "Spotify",
  lastfm: "Last.fm",
};

function formatPlayedAt(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Makassar",
  }).format(date);
}

function formatTime(ms?: number) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return null;

  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

const Reel = memo(function Reel({ spinning }: { spinning: boolean }) {
  const reduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="h-9 w-9"
      animate={spinning && !reduced ? { rotate: 360 } : { rotate: 0 }}
      transition={
        spinning && !reduced
          ? { repeat: Infinity, duration: 7, ease: "linear" }
          : { duration: 0.2 }
      }
    >
      <circle cx="20" cy="20" r="15" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="5.5" fill="var(--ink)" />
      {[0, 60, 120].map((angle) => (
        <rect
          key={angle}
          x="19.2"
          y="7"
          width="1.6"
          height="9"
          fill="var(--ink)"
          transform={`rotate(${angle} 20 20)`}
        />
      ))}
      <circle cx="20" cy="20" r="15" fill="none" stroke="var(--ink)" strokeWidth="0.5" opacity="0.3" />
    </motion.svg>
  );
});

export function SpotifyNowPlaying() {
  const [data, setData] = useState<Playback | null>(null);
  const [view, setView] = useState<ViewState>("loading");
  const [receivedAt, setReceivedAt] = useState<number | null>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/now-playing", {
        cache: "no-store",
        signal,
      });

      if (!response.ok) throw new Error("Spotify tidak merespons");

      const json = (await response.json()) as Playback;

      if (json.status === "unavailable") {
        setView("error");
        setData(null);
        setReceivedAt(null);
        return;
      }

      setData(json);
      setView("ready");
      setReceivedAt(Date.now());
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setView("error");
      setData(null);
      setReceivedAt(null);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);

    const interval = setInterval(() => load(), 20_000);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [load]);

  const track = data?.track;
  const playing = data?.status === "playing";

  const duration = track?.durationMs;
  const durationMs =
    typeof duration === "number" && duration > 0 ? duration : null;
  const baseElapsed =
    typeof track?.progressMs === "number" ? track.progressMs : null;
  const hasProgress = playing && durationMs !== null && baseElapsed !== null;
  const progress =
    hasProgress && durationMs !== null && baseElapsed !== null
      ? Math.min(100, Math.max(0, (baseElapsed / durationMs) * 100))
      : 0;

  /*
    Ticker menulis langsung ke transform bilah lewat ref. Sebelumnya satu
    setState per detik membangun ulang seluruh panel (daftar lima lagu ikut
    dihitung ulang) padahal yang berubah hanya posisi bilah.
  */
  useEffect(() => {
    if (!hasProgress || !receivedAt || durationMs === null) return;

    const start = Date.now();
    const initial = progress;

    const tick = () => {
      const node = progressRef.current;
      if (!node) return;

      const next = Math.min(
        100,
        initial + ((Date.now() - start) / durationMs) * 100
      );
      node.style.transform = `translateX(-${100 - next}%)`;
    };

    tick();
    const interval = setInterval(tick, 1_000);

    return () => clearInterval(interval);
  }, [hasProgress, receivedAt, durationMs, progress]);

  const playedAt = formatPlayedAt(data?.playedAt);
  const source = data?.source ? SOURCE_LABEL[data.source] : null;
  const sourceName = source ?? "Last.fm";
  const recent = (data?.recent ?? []).slice(0, 5);

  let statusText = "Memeriksa";
  if (view === "error") statusText = "Tidak merespons";
  if (view === "ready" && data?.status === "idle") statusText = "Belum ada lagu";
  if (view === "ready" && data?.status === "playing") statusText = "Sedang diputar";
  if (view === "ready" && data?.status === "last-played") {
    statusText = "Terakhir diputar";
  }

  return (
    <div className="relative">
      <div className="flex items-center justify-between gap-3 border-b border-ink/25 pb-2 font-label text-[11px] text-ink-70">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-2 w-2 ${playing ? "bg-clay" : "bg-ink/30"}`}
          />
          Musik / {statusText}
        </span>
        <span>{sourceName}</span>
      </div>

      <div className="mt-3 flex min-h-[112px] items-center gap-4 border-2 border-ink bg-paper-warm p-3">
        {track?.albumImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={track.albumImageUrl}
            alt={`Sampul album ${track.album ?? track.title}`}
            width={72}
            height={72}
            className="h-[72px] w-[72px] shrink-0 border border-ink object-cover grayscale"
          />
        ) : (
          <span
            aria-hidden="true"
            className="halftone flex h-[72px] w-[72px] shrink-0 items-center justify-center border border-ink/40 bg-paper text-ink-70"
          >
            <span className="font-label text-[11px]">Musik</span>
          </span>
        )}

        <div className="min-w-0 flex-1">
          {view === "loading" ? (
            <p className="font-label text-[11px] text-ink-70" aria-live="polite">
              Memeriksa pemutar
            </p>
          ) : null}

          {view === "error" ? (
            <div aria-live="polite">
              <p className="type-note text-ink">Pemutar tidak merespons.</p>
              <button
                type="button"
                onClick={() => {
                  setView("loading");
                  load();
                }}
                className="font-label mt-2 min-h-11 text-[11px] text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay"
              >
                Coba lagi
              </button>
            </div>
          ) : null}

          {view === "ready" && !track ? (
            <div aria-live="polite">
              <p className="type-note text-ink">Belum ada lagu hari ini.</p>
              <button
                type="button"
                onClick={() => {
                  setView("loading");
                  load();
                }}
                className="font-label mt-2 min-h-11 text-[11px] text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay"
              >
                Periksa lagi
              </button>
            </div>
          ) : null}

          {track ? (
            <div>
              <p className="truncate font-display text-[1.15rem] leading-tight font-semibold text-ink">
                {track.title}
              </p>
              <p className="type-note mt-1 truncate text-ink-70">{track.artist}</p>
              {data?.status === "last-played" ? (
                <p className="font-label mt-2 text-[11px] text-ink-70">
                  {playedAt ? `Diputar ${playedAt}` : "Tidak sedang diputar"}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {track?.songUrl ? (
          <a
            href={track.songUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Buka ${track.title} di ${sourceName}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center border border-ink/30 text-ink transition-colors hover:border-ink hover:bg-sun"
          >
            <ArrowIcon className="h-4 w-4" />
          </a>
        ) : null}
      </div>

      {hasProgress ? (
        <div className="mt-3">
          <div
            className="relative h-1.5 w-full overflow-hidden bg-ink/15"
            role="progressbar"
            aria-label="Posisi lagu"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            aria-valuetext={`${formatTime(baseElapsed ?? 0) ?? "0:00"} dari ${
              formatTime(durationMs ?? 0) ?? "0:00"
            }`}
          >
            <span
              ref={progressRef}
              className="pencil-hatch absolute inset-y-0 left-0 w-full text-clay"
              style={{ transform: `translateX(-${100 - progress}%)` }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 right-0 w-[2px] -rotate-2 bg-clay"
              />
            </span>
          </div>
        </div>
      ) : null}

      {playing && !hasProgress ? (
        <div className="mt-3">
          <div
            className="relative h-1.5 w-full overflow-hidden bg-ink/15"
            aria-hidden="true"
          >
            <span className="progress-indeterminate pencil-hatch absolute inset-y-0 left-0 w-1/3 text-clay" />
          </div>
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-4 border-b border-ink/25 pb-2">
        <div className="flex items-center gap-2" aria-hidden="true">
          <Reel spinning={playing} />
          <span className="h-px w-10 bg-ink/30 sm:w-16" />
          <Reel spinning={playing} />
        </div>
        <span className="flex items-center gap-1.5 font-label text-[11px] text-ink-70">
          <SpotifyMark className="h-3.5 w-3.5 text-ink opacity-70" />
          Spotify
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-label text-[11px] text-ink-70">5 terakhir</p>
          {recent.length ? (
            <p className="font-label text-[11px] text-ink-70">{sourceName}</p>
          ) : null}
        </div>

        {recent.length ? (
          <ol aria-label="Lima lagu terakhir" className="mt-1">
            {recent.map((item, index) => {
              const date = formatPlayedAt(item.playedAt);

              const row = (
                <>
                  <span className="w-4 shrink-0 font-mono text-[11px] text-ink-70">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  {item.albumImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.albumImageUrl}
                      alt=""
                      aria-hidden="true"
                      width={32}
                      height={32}
                      className="h-8 w-8 shrink-0 border border-ink/40 object-cover grayscale"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="pencil-hatch h-8 w-8 shrink-0 border border-ink/30 text-ink/40"
                    />
                  )}

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] leading-snug text-ink">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] leading-snug text-ink-70">
                      {item.artist}
                    </span>
                  </span>

                  {date ? (
                    <span className="shrink-0 font-label text-[11px] whitespace-nowrap text-ink-70">
                      {date}
                    </span>
                  ) : null}
                </>
              );

              return (
                <li
                  key={`${item.title}-${item.artist}-${item.playedAt ?? index}`}
                  className="border-b border-dashed border-ink/20 last:border-b-0"
                >
                  {item.songUrl ? (
                    <a
                      href={item.songUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka ${item.title} oleh ${item.artist} di ${sourceName}`}
                      className="group flex min-h-11 items-center gap-2.5 py-2 transition-colors hover:bg-sun/25"
                    >
                      {row}
                      <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-ink-70 transition-transform group-hover:-translate-y-0.5 group-hover:text-ink" />
                    </a>
                  ) : (
                    <div className="flex min-h-11 items-center gap-2.5 py-2">
                      {row}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-2 text-[13px] leading-relaxed text-ink-70" aria-live="polite">
            {view === "loading"
              ? "Memuat riwayat."
              : view === "error"
                ? "Riwayat belum bisa dimuat."
                : "Belum ada riwayat lagu."}
          </p>
        )}
      </div>
    </div>
  );
}
