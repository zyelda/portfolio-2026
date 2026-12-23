"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Board } from "../board";
import { NOTE_SLOTS, WALL_H, WALL_W } from "../engine/world";
import { Kid } from "../kid";
import { setScene, useSceneValue } from "../scene-store";
import { btn } from "../ui";

type Note = { id: string; message: string; created_at: string };
type Load = "loading" | "ready" | "offline";
type Submit = "idle" | "sending" | "error";

const COLORS = ["#fff3a6", "#ffd6e0", "#d4eaff", "#dcf5cf"];
const MAX = 280;
const STICK_MS = 1300;

function oldestSlot(slots: (Note | null)[]) {
  const empty = slots.findIndex((s) => !s);
  if (empty >= 0) return empty;
  let pick = 0;
  slots.forEach((note, i) => {
    if (note && slots[pick] && note.created_at < slots[pick]!.created_at) pick = i;
  });
  return pick;
}

/* Satu catatan di batang. Ketuk atau fokus untuk membesarkan dan membaca seluruh isinya. */
const StuckNote = memo(function StuckNote({ note, index }: { note: Note; index: number }) {
  const [open, setOpen] = useState(false);
  const slot = NOTE_SLOTS[index];
  return (
    <li
      className={cn("absolute", open ? "z-20 w-[212px]" : "z-0 w-[104px]")}
      style={{ left: Math.min(WALL_W - (open ? 212 : 104), Math.max(0, slot.x - (open ? 106 : 52))), top: slot.y - 46 }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        data-ink="note"
        data-seed={index}
        data-nail="top"
        data-color={COLORS[index % COLORS.length]}
        data-tilt={open ? 0 : slot.r}
        data-swing="3"
        data-pivot="0.5 0.1"
        data-flutter="5"
        className="relative block min-h-[92px] w-full px-3 pt-6 pb-3 text-left"
      >
        <span className={cn("block break-words", open ? "text-[22px] leading-[27px]" : "line-clamp-3 text-[15px] leading-[18px]")}>{note.message}</span>
      </button>
    </li>
  );
});

/*
  Dua papan yang berbagi satu keadaan: awan pikiran berisi tempat menulis,
  dan catatan yang menempel di batang. Tombolnya papan yang dipegang anak
  perempuan. Setelah terkirim, anak laki-laki berjalan ke batang; catatan
  baru muncul tepat saat tangannya menyentuh kulit kayu.
*/
export function GuestbookBoards() {
  const [slots, setSlots] = useState<(Note | null)[]>(() => Array(NOTE_SLOTS.length).fill(null));
  const [load, setLoad] = useState<Load>("loading");
  const [message, setMessage] = useState("");
  const [submit, setSubmit] = useState<Submit>("idle");
  const [errorText, setErrorText] = useState("");
  const [done, setDone] = useState(false);
  const reduced = useSceneValue("reduced");
  const lastTyping = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const loadNotes = useCallback(async () => {
    try {
      const response = await fetch("/api/anonymous", { cache: "no-store" });
      if (!response.ok) throw new Error("offline");
      const json = await response.json();
      const notes: Note[] = Array.isArray(json?.notes) ? json.notes : [];
      setSlots(Array.from({ length: NOTE_SLOTS.length }, (_, i) => notes[i] ?? null));
      setLoad("ready");
    } catch {
      setLoad("offline");
    }
  }, []);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    setScene({ noteCount: slots.filter(Boolean).length });
  }, [slots]);

  const onType = (value: string) => {
    setMessage(value);
    setDone(false);
    if (submit === "error") setSubmit("idle");
    const now = performance.now();
    if (now - lastTyping.current > 120) {
      lastTyping.current = now;
      setScene({ typingAt: now });
    }
  };

  const send = async () => {
    const trimmed = message.trim();
    if (!trimmed || submit === "sending") return;
    setSubmit("sending");
    setErrorText("");
    try {
      const response = await fetch("/api/anonymous", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Catatan gagal dikirim.");
      const note = json?.note as Note | undefined;
      if (!note?.id) throw new Error("Catatan tersimpan, tetapi belum bisa ditampilkan.");

      const slot = oldestSlot(slots);
      setScene({ stickAt: performance.now(), stickSlot: slot, typingAt: -1e9 });
      setMessage("");
      setSubmit("idle");
      setDone(true);
      timer.current = window.setTimeout(
        () => {
          setSlots((current) => current.map((n, i) => (i === slot ? note : n)));
          setLoad("ready");
        },
        reduced ? 0 : STICK_MS
      );
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : "Catatan gagal dikirim.");
      setSubmit("error");
    }
  };

  const status =
    submit === "error"
      ? errorText
      : done
        ? "Terkirim, sedang ditempel."
        : load === "offline"
          ? "Buku tamu sedang tutup."
          : message.length > MAX - 40
            ? `Sisa ${MAX - message.length} huruf`
            : "";

  return (
    <>
      <Board id="guest" beat="guest" as="section" labelledBy="catatan-judul" className="w-[440px]">
        <form
          id="catatan-form"
          data-ink="cloud"
          className="px-[62px] pt-[50px] pb-[46px]"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <h2 id="catatan-judul">
            <label htmlFor="catatan-isi" className="font-crayon block text-center text-[32px] leading-[36px]">
              <Kid text="Tinggalkan catatan" />
            </label>
          </h2>
          <div data-ink="lines" data-gap="34" className="mt-2 h-[102px]">
            <textarea
              id="catatan-isi"
              value={message}
              onChange={(event) => onType(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  send();
                }
              }}
              maxLength={MAX}
              rows={3}
              disabled={submit === "sending"}
              aria-describedby="catatan-status"
              placeholder="Tanpa nama, dibaca semua orang"
              className="block h-full w-full resize-none bg-transparent px-1 text-[22px] leading-[34px] placeholder:text-[#6a625b] disabled:opacity-60"
            />
          </div>
          <p id="catatan-status" aria-live="polite" className={cn("mt-2 min-h-6 text-center text-[18px] leading-6", submit === "error" && "text-[#a3261f]")}>
            {status}
          </p>
        </form>
      </Board>

      <Board id="stick" beat="guest" className="w-[176px]">
        <button type="submit" form="catatan-form" disabled={!message.trim() || submit === "sending"} data-ink="sign" data-tilt="-3" className={`${btn} min-h-14 w-full px-3`}>
          {submit === "sending" ? "Mengirim" : "Tempel"}
        </button>
      </Board>

      <Board id="wall" beat="wall" as="section" labelledBy="dinding-judul" style={{ width: WALL_W, height: WALL_H }}>
        <h2 id="dinding-judul" className="sr-only">
          Catatan pengunjung
        </h2>
        <ul aria-labelledby="dinding-judul">{slots.map((note, i) => (note ? <StuckNote key={note.id} note={note} index={i} /> : null))}</ul>
      </Board>
    </>
  );
}
