import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/*
  WakaTime menolak API key biasa di endpoint stats, jadi datanya dibaca dari
  tautan share JSON publik (wakatime.com/share/embed, Last 7 Days):
  WAKATIME_LANGUAGES_URL untuk grafik Languages, dan WAKATIME_ACTIVITY_URL
  (opsional) untuk grafik Coding Activity yang memberi total jam.
*/

type Language = { name: string; percent: number };

const TIMEOUT = 8000;

function durationText(seconds: number) {
  const total = Math.round(seconds / 60);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return `${minutes} menit`;
  return minutes ? `${hours} jam ${minutes} menit` : `${hours} jam`;
}

async function readRows<T>(url: string): Promise<T[]> {
  const request = () => fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) });

  let response = await request().catch(() => null);
  if (!response || response.status >= 500) response = await request();
  if (!response.ok) throw new Error(`WakaTime ${response.status}`);

  const json = await response.json();
  return Array.isArray(json?.data) ? json.data : [];
}

/* "Other" adalah gabungan sisa dari WakaTime, bukan nama bahasa. */
async function readLanguages(url: string): Promise<Language[]> {
  const rows = await readRows<{ name?: unknown; percent?: number }>(url);
  return rows.flatMap(({ name, percent }) =>
    typeof name === "string" && name !== "Other" ? [{ name, percent: Number(percent) || 0 }] : []
  );
}

async function readTotal(url: string): Promise<string | null> {
  const days = await readRows<{ grand_total?: { total_seconds?: number } }>(url);
  const seconds = days.reduce((sum, day) => sum + (Number(day?.grand_total?.total_seconds) || 0), 0);
  return days.length ? durationText(seconds) : null;
}

/* Selama pembaruan gagal, hasil terakhir yang berhasil tetap dipakai. */
const cachedLanguages = unstable_cache(readLanguages, ["wakatime-languages"], { revalidate: 900 });
const cachedTotal = unstable_cache(readTotal, ["wakatime-total"], { revalidate: 900 });

export async function GET() {
  const languagesUrl = process.env.WAKATIME_LANGUAGES_URL?.trim();
  const activityUrl = process.env.WAKATIME_ACTIVITY_URL?.trim();
  if (!languagesUrl) {
    return NextResponse.json({ error: "WakaTime belum dikonfigurasi. Isi WAKATIME_LANGUAGES_URL." }, { status: 503 });
  }

  try {
    const [languages, total] = await Promise.all([
      cachedLanguages(languagesUrl),
      activityUrl ? cachedTotal(activityUrl).catch(() => null) : null,
    ]);
    return NextResponse.json(
      { data: { languages, total } },
      { headers: { "Cache-Control": `public, s-maxage=${total ? 900 : 60}, stale-while-revalidate=3600` } }
    );
  } catch (error) {
    console.error("WakaTime error:", error);
    return NextResponse.json({ error: "WakaTime tidak merespons." }, { status: 502 });
  }
}
