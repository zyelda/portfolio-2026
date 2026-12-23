"use client";

import { useCallback, useEffect, useState } from "react";
import { Board } from "../board";
import { Kid } from "../kid";
import { Underline } from "../sketch-bits";
import { inkLink } from "../ui";

type Language = { name: string; percent: number };
type Stats = { languages: Language[]; total: string | null };
type View = { kind: "loading" } | { kind: "error" } | { kind: "ready"; stats: Stats };

const CRAYONS = ["#e2342f", "#3b82d6", "#f5c518", "#3f9e4c"];

/*
  Waktu coding dari WakaTime, dipaku di tiang kotak pos dan berkibar kena
  angin. Panjang tiap krayon sebanding dengan waktunya, diukur dari bahasa
  yang paling lama dipakai; angkanya tetap ditulis.
*/
export function CodingBoard() {
  const [view, setView] = useState<View>({ kind: "loading" });

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const response = await fetch("/api/wakatime");
      if (!response.ok) throw new Error("wakatime");
      const json = await response.json();
      if (!json?.data) throw new Error("empty");
      setView({ kind: "ready", stats: json.data as Stats });
    } catch {
      setView({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const languages = view.kind === "ready" ? view.stats.languages.filter((l) => l.percent > 0).slice(0, 4) : [];
  const top = Math.max(...languages.map((l) => l.percent), 1);
  const total = view.kind === "ready" ? view.stats.total : null;

  return (
    <Board id="coding" beat="coding" as="section" labelledBy="coding-judul" className="w-[360px]">
      <div
        data-ink="paper"
        data-nail="top"
        data-swing="2.6"
        data-pivot="0.5 0.03"
        data-flutter="11"
        className="flex min-h-[360px] flex-col px-8 pt-9 pb-9"
      >
        <h2 id="coding-judul" className="font-crayon text-center text-[36px] leading-[40px]">
          <Kid text="Waktu coding" />
        </h2>
        <p className="text-center text-[19px] leading-6 text-[#5d5650]">7 hari terakhir{total ? `: ${total}` : ""}</p>

        <div aria-live="polite" className="mt-4 flex flex-1 flex-col justify-center">
          {view.kind === "loading" ? (
            <p className="text-center text-[21px]">Memuat catatan.</p>
          ) : view.kind === "error" ? (
            <div className="text-center">
              <p className="text-[21px] leading-7">Catatannya belum bisa dimuat.</p>
              <button type="button" onClick={load} className={`${inkLink} font-crayon text-[23px]`}>
                Coba lagi
                <Underline />
              </button>
            </div>
          ) : languages.length ? (
            <ul className="flex flex-col gap-3">
              {languages.map((lang, i) => (
                <li key={lang.name}>
                  <p className="flex items-baseline justify-between text-[20px] leading-6">
                    <span className="font-crayon text-[22px]">{lang.name}</span>
                    <span className="text-[18px]">{Math.round(lang.percent)}%</span>
                  </p>
                  <span
                    aria-hidden="true"
                    data-ink="crayon"
                    data-seed={i}
                    data-color={CRAYONS[i % CRAYONS.length]}
                    data-value={(lang.percent / top).toFixed(3)}
                    className="mt-0.5 block h-[19px] w-full"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-[21px] leading-7">Minggu ini belum ada yang tercatat.</p>
          )}
        </div>
      </div>
    </Board>
  );
}
