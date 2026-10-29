"use client";

import { useCallback, useEffect, useState } from "react";

type Language = {
  name: string;
  text: string;
  percent: number;
};

type Stats = {
  languages?: Language[];
  human_readable_total?: string;
};

type ViewState = "loading" | "ready" | "error";

/*
  Porsi bahasa dibaca sebagai enam belas kotak, bukan satu bilah. Setiap blok
  mewakili 6,25 persen, jadi 50 persen berarti delapan blok terisi.
*/
const BLOCK_COUNT = 16;

export function CodingStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [view, setView] = useState<ViewState>("loading");

  const load = useCallback(async () => {
    setView("loading");

    try {
      const response = await fetch("/api/wakatime");
      if (!response.ok) throw new Error("WakaTime tidak merespons");

      const json = await response.json();
      if (!json?.data) throw new Error("Data WakaTime kosong");

      setStats(json.data);
      setView("ready");
    } catch {
      setStats(null);
      setView("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (view === "loading") {
    return (
      <p className="font-mono text-[13px] text-ink-70" aria-live="polite">
        Memuat catatan WakaTime.
      </p>
    );
  }

  if (view === "error") {
    return (
      <div aria-live="polite">
        <p className="font-mono text-[13px] text-ink">
          WakaTime tidak merespons.
        </p>
        <button
          type="button"
          onClick={load}
          className="font-label mt-2 min-h-11 text-[11px] text-ink underline decoration-clay decoration-2 underline-offset-4 hover:text-clay"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (!stats?.languages?.length) {
    return (
      <p className="font-mono text-[13px] text-ink-70" aria-live="polite">
        Belum ada aktivitas tercatat dalam 7 hari.
      </p>
    );
  }

  return (
    <div>
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">
          Bahasa pemrograman yang dipakai dalam 7 hari terakhir menurut WakaTime
        </caption>
        <thead>
          <tr className="border-b border-ink">
            <th scope="col" className="w-7 pb-2 text-left font-label text-[11px] font-normal text-ink-70">
              No
            </th>
            <th scope="col" className="pb-2 text-left font-label text-[11px] font-normal text-ink-70">
              Bahasa
            </th>
            <th scope="col" className="w-[36%] pb-2 pl-3 text-left font-label text-[11px] font-normal text-ink-70 sm:w-[40%]">
              Porsi
            </th>
            <th scope="col" className="w-12 pb-2 text-right font-label text-[11px] font-normal text-ink-70">
              %
            </th>
            <th scope="col" className="hidden w-24 pb-2 pl-4 text-right font-label text-[11px] font-normal text-ink-70 sm:table-cell">
              Waktu
            </th>
          </tr>
        </thead>
        <tbody>
          {stats.languages.slice(0, 5).map((language, index) => {
            const percent = Math.round(language.percent);
            const filledBlocks =
              percent > 0
                ? Math.max(1, Math.min(BLOCK_COUNT, Math.round((percent / 100) * BLOCK_COUNT)))
                : 0;

            return (
              <tr
                key={language.name}
                className="border-b border-dashed border-ink/25 last:border-b-0"
              >
                <td className="py-2.5 align-middle font-mono text-[11px] text-ink-70">
                  {String(index + 1).padStart(2, "0")}
                </td>
                <td className="truncate py-2.5 pr-2 align-middle font-mono text-[13px] text-ink">
                  {language.name}
                </td>
                <td className="py-2.5 pl-3 align-middle">
                  {/*
                    Enam belas blok, bukan satu bilah kontinu. Blok terisi
                    memakai arsiran pensil; blok kosong hanya garis putus
                    tipis. Sudut tiap blok digeser sedikit supaya tidak
                    terbaca sebagai meteran digital.
                  */}
                  <span
                    role="img"
                    aria-label={`${language.name} ${percent} persen, ${filledBlocks} dari 16 blok terisi`}
                    className="flex items-end gap-[1.5px]"
                  >
                    {Array.from({ length: BLOCK_COUNT }, (_, block) => {
                      const on = block < filledBlocks;

                      return (
                        <span
                          key={block}
                          aria-hidden="true"
                          className={
                            on
                              ? "pencil-hatch block flex-1 border border-ink/55 text-ink opacity-90"
                              : "block flex-1 border border-dashed border-ink/25"
                          }
                          style={{
                            height: block % 2 === 0 ? "11px" : "12px",
                            transform: `rotate(${(block % 3) - 1}deg)`,
                          }}
                        />
                      );
                    })}
                  </span>
                </td>
                <td className="py-2.5 text-right align-middle font-mono text-[12px] text-ink tnum">
                  {percent}
                </td>
                <td className="hidden py-2.5 pl-4 text-right align-middle font-mono text-[11px] whitespace-nowrap text-ink-70 sm:table-cell">
                  {language.text}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink pt-2 font-label text-[11px] text-ink-70">
        <span>Total 7 hari</span>
        <span>{stats.human_readable_total ?? "Tidak tercatat"}</span>
      </div>
      <p className="mt-1 font-label text-[11px] text-ink-70">
        Sumber WakaTime
      </p>
    </div>
  );
}
