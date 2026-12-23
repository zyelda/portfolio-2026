"use client";

import { useState } from "react";
import { Board } from "../board";
import { Kid } from "../kid";
import { setScene } from "../scene-store";
import { btn } from "../ui";

type Say = { kind: "hello" } | { kind: "thinking" } | { kind: "answer"; text: string } | { kind: "error"; text: string };

/*
  Burung di sarang puncak pohon adalah burung peliharaan Toriq. Awannya hanya
  berisi ucapan burung. Pertanyaan ditulis di kertas di bawah sarang dan
  dikirim ke /api/chat; selama menunggu, burung memiringkan kepala.
*/
export function BirdBoards() {
  const [question, setQuestion] = useState("");
  const [say, setSay] = useState<Say>({ kind: "hello" });
  const busy = say.kind === "thinking";

  const ask = async () => {
    const q = question.trim();
    if (!q || busy) return;
    setQuestion("");
    setSay({ kind: "thinking" });
    setScene({ bird: "thinking" });
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || typeof json?.reply !== "string") {
        throw new Error(response.status === 429 ? "Aku capek menjawab. Coba lagi beberapa menit lagi." : "Aku belum bisa menjawab sekarang. Coba lagi nanti.");
      }
      setSay({ kind: "answer", text: json.reply });
      setScene({ bird: "answer", birdAt: performance.now() });
    } catch (error) {
      setQuestion(q);
      setSay({ kind: "error", text: error instanceof Error ? error.message : "Aku belum bisa menjawab sekarang." });
      setScene({ bird: "idle" });
    }
  };

  return (
    <>
      <Board id="birdsay" beat="bird" className="w-[390px]">
        <div data-ink="cloud" className="px-[54px] py-[46px]">
          {/* Tinggi tetap: kalau awan berubah ukuran, kamera ikut bergeser. Jawaban panjang digulir di dalam awan. */}
          <div aria-live="polite" tabIndex={0} aria-label="Jawaban burung" className="ink-scroll flex h-[146px] flex-col overflow-y-auto">
            <div className="my-auto text-center">
              {say.kind === "hello" ? (
                <p className="font-crayon text-[32px] leading-[36px]">
                  <Kid text="Cuit! Mau tanya apa?" />
                </p>
              ) : say.kind === "thinking" ? (
                <p className="font-crayon text-[32px] leading-[36px]">
                  <Kid text="Hmm, sebentar" />
                </p>
              ) : (
                <p className={`whitespace-pre-line ${say.text.length > 130 ? "text-[19px] leading-6" : "text-[21px] leading-[27px]"} ${say.kind === "error" ? "text-[#a3261f]" : ""}`}>{say.text}</p>
              )}
            </div>
          </div>
        </div>
      </Board>

      <Board id="bird" beat="bird" as="section" labelledBy="burung-judul" className="w-[480px] max-w-none">
        <h2 id="burung-judul" className="sr-only">
          Tanya burung peliharaan Toriq
        </h2>
        <form
          className="flex items-center gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            ask();
          }}
        >
          <div data-ink="paper" data-tilt="-1.4" data-swing="0.6" data-pivot="0.1 0.5" className="min-w-0 flex-1 px-5 py-1">
            <label htmlFor="burung-tanya" className="sr-only">
              Pertanyaan untuk burung
            </label>
            <div data-ink="lines" data-gap="54">
              <input
                id="burung-tanya"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={300}
                disabled={busy}
                placeholder="Toriq bisa apa saja?"
                autoComplete="off"
                className="block h-[56px] w-full bg-transparent text-[23px] placeholder:text-[#6a625b] disabled:opacity-60"
              />
            </div>
          </div>
          <button type="submit" disabled={busy || !question.trim()} data-ink="button" data-tilt="2" className={`${btn} min-h-14`}>
            Tanya
          </button>
        </form>
      </Board>
    </>
  );
}
