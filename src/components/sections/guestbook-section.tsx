"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { PlateHeader } from "@/components/ui/plate-header";

type Note = {
  id: string;
  message: string;
  created_at: string;
};

type ViewState = "loading" | "ready" | "error";
type SubmitState = "idle" | "loading" | "success" | "error";

const ROTATIONS = [-1.4, 0.9, -0.7, 1.5, -1, 0.6];
const TAPE = ["bg-sun/55", "bg-sky/75", "bg-pine/25"];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(date);
}

/*
  Dinding catatan dipisah dari form dan dimemo. State teks berada di induk,
  jadi tanpa memo setiap huruf yang diketik akan merender ulang semua kartu
  yang bisa diseret.
*/
const NoteWall = memo(function NoteWall({
  notes,
  reduced,
}: {
  notes: Note[];
  reduced: boolean | null;
}) {
  const wallRef = useRef<HTMLUListElement>(null);

  return (
    <ul
      ref={wallRef}
      aria-live="polite"
      aria-label="Catatan pengunjung"
      className="relative grid grid-cols-1 items-start gap-5 sm:grid-cols-2"
    >
      {notes.map((note, index) => (
        <motion.li
          key={note.id}
          drag={reduced ? false : true}
          dragConstraints={wallRef}
          dragElastic={0.12}
          dragMomentum={false}
          whileDrag={{ rotate: 0, zIndex: 30 }}
          style={{ rotate: ROTATIONS[index % ROTATIONS.length] }}
          className="relative cursor-grab border border-ink/30 bg-paper-warm px-4 pt-6 pb-4 select-none active:cursor-grabbing"
        >
          <span
            aria-hidden="true"
            className={`absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-1 border border-ink/10 ${
              TAPE[index % TAPE.length]
            }`}
          />
          <div className="flex items-center justify-between gap-3 font-label text-[11px] text-ink-70">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <span>{formatDate(note.created_at)}</span>
          </div>
          <p className="font-hand mt-2 break-words text-ink">{note.message}</p>
        </motion.li>
      ))}
    </ul>
  );
});

export function GuestbookSection() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [view, setView] = useState<ViewState>("loading");
  const [message, setMessage] = useState("");
  const [submit, setSubmit] = useState<SubmitState>("idle");
  const [errorText, setErrorText] = useState("");
  const reduced = useReducedMotion();

  const loadNotes = useCallback(async () => {
    setView("loading");

    try {
      const response = await fetch("/api/anonymous", { cache: "no-store" });
      if (!response.ok) throw new Error("Gagal memuat");

      const json = await response.json();
      setNotes(Array.isArray(json?.notes) ? json.notes : []);
      setView("ready");
    } catch {
      setView("error");
    }
  }, []);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || submit === "loading") return;

    setSubmit("loading");
    setErrorText("");

    try {
      const response = await fetch("/api/anonymous", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      const json = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(json?.error ?? "Catatan gagal ditempel.");
      }

      const note = json?.note as Note | undefined;
      if (!note?.id) {
        throw new Error("Catatan tersimpan, tetapi dinding belum bisa memuatnya.");
      }

      setNotes((current) => [note, ...current]);
      setMessage("");
      setSubmit("success");
      setView("ready");
    } catch (error) {
      setErrorText(
        error instanceof Error ? error.message : "Catatan gagal ditempel."
      );
      setSubmit("error");
    }
  };

  return (
    <section
      id="guestbook"
      className="paper-grain-sage on-sage relative bg-sage py-[var(--space-section)]"
    >
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 md:px-8">
        <PlateHeader
          tone="sage"
          plate="Buku tamu"
          title="Tinggalkan satu kalimat."
          standfirst="Buku tamu ini terbuka untuk siapa saja. Tulis satu pesan singkat, lalu geser tempelannya kalau mengganggu pandangan. Catatan yang kamu kirim langsung tampil di dinding ini."
        />

        <div className="grid grid-cols-12 gap-x-6 gap-y-12">
          <form
            onSubmit={handleSubmit}
            className="col-span-12 border-2 border-ink bg-paper-warm p-5 shadow-print sm:p-7 lg:col-span-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-ink/30 pb-3">
              <p className="font-label text-[11px] text-ink-70">Buku tamu</p>
              <span className="h-2.5 w-2.5 bg-clay" aria-hidden="true" />
            </div>

            <label
              htmlFor="guestbook-note"
              className="mt-5 block font-display text-xl leading-snug font-semibold text-ink"
            >
              Catatan
            </label>
            <p id="guestbook-help" className="type-note mt-2 text-ink-70">
              Tampil publik di dinding ini. Maksimal 280 karakter.
            </p>

            <textarea
              id="guestbook-note"
              name="note"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                if (submit === "success" || submit === "error") setSubmit("idle");
              }}
              disabled={submit === "loading"}
              maxLength={280}
              rows={5}
              required
              aria-describedby="guestbook-help"
              placeholder="Satu kalimat yang kamu tinggalkan."
              className="mt-4 w-full resize-y border-2 border-ink bg-paper p-3 text-[15px] leading-relaxed text-ink placeholder:text-ink-70 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-clay disabled:opacity-60"
            />

            <div className="mt-2 flex items-center justify-end gap-3 font-label text-[11px] text-ink-70">
              <span>{message.length}/280</span>
            </div>

            <button
              type="submit"
              disabled={!message.trim() || submit === "loading"}
              className="press mt-4 inline-flex min-h-11 w-full items-center justify-center border-2 border-ink bg-ink px-4 py-2 text-[15px] font-medium text-paper shadow-print-sm hover:bg-pine disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submit === "loading" ? "Menempel catatan" : "Tempel catatan"}
            </button>

            <p
              role="status"
              aria-live="polite"
              className="mt-3 min-h-5 text-[14px] leading-relaxed"
            >
              {submit === "success" ? (
                <span className="text-pine">Catatan tertempel. Terima kasih.</span>
              ) : null}
              {submit === "error" ? (
                <span className="text-clay">{errorText}</span>
              ) : null}
            </p>

            <p className="mt-1 border-t border-ink/15 pt-3 font-label text-[11px] text-ink-70">
              Masuk ke{" "}
              <a
                href="/admin"
                className="-my-4 inline-block py-4 text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay"
              >
                kotak masuk pemilik
              </a>
              .
            </p>
          </form>

          <div className="col-span-12 lg:col-span-7 lg:col-start-6">
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-ink/30 pb-2">
              <p className="font-label text-[11px] text-ink">Dinding catatan</p>
              {view === "ready" ? (
                <p className="font-label text-[11px] text-ink">
                  {notes.length} catatan
                </p>
              ) : null}
            </div>

            {view === "loading" ? (
              <p className="font-mono text-[13px] text-ink" aria-live="polite">
                Memuat catatan.
              </p>
            ) : null}

            {view === "error" ? (
              <div aria-live="polite">
                <p className="font-mono text-[13px] text-ink">
                  Catatan belum bisa dimuat.
                </p>
                <button
                  type="button"
                  onClick={loadNotes}
                  className="font-label mt-2 min-h-11 text-[11px] text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay"
                >
                  Coba lagi
                </button>
              </div>
            ) : null}

            {view === "ready" && !notes.length ? (
              <div className="border border-dashed border-ink/40 px-6 py-10">
                <p className="font-display text-xl leading-snug font-semibold text-ink">
                  Dinding masih kosong.
                </p>
                <p className="type-note mt-2 max-w-[40ch] text-ink">
                  Tinggalkan satu kalimat, nanti muncul di sini.
                </p>
              </div>
            ) : null}

            {view === "ready" && notes.length ? (
              <NoteWall notes={notes} reduced={reduced} />
            ) : null}

            <p className="mt-5 font-label text-[11px] text-ink">
              {notes.length ? "Tarik tempelan untuk memindahkannya" : null}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
