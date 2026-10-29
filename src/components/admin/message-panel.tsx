"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/*
  Dua tab, bukan tiga: pesan yang tampil dan pesan yang disembunyikan.
  Tidak ada pengelompokan berdasarkan umur lagi, karena yang perlu diputuskan
  pemilik situs hanya "boleh tampil" atau "jangan tampil".
*/

export type AdminMessage = {
  id: string;
  message: string;
  created_at: string;
  is_hidden: boolean;
};

type Tab = "visible" | "hidden";
type View = "loading" | "ready" | "error";

type Notice = { tone: "ok" | "error"; text: string } | null;

function formatStamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function MessagePanel({
  token,
  onUnauthorized,
}: {
  token: string;
  onUnauthorized: () => void;
}) {
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [view, setView] = useState<View>("loading");
  const [tab, setTab] = useState<Tab>("visible");
  const [busyId, setBusyId] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setView("loading");

      try {
        const response = await fetch("/api/admin/messages", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        if (response.status === 401) {
          onUnauthorized();
          return;
        }

        const json = await response.json().catch(() => null);
        if (!response.ok) throw new Error(json?.error ?? "Pesan gagal dimuat.");

        setMessages(Array.isArray(json?.messages) ? json.messages : []);
        setView("ready");
      } catch (error) {
        setNotice({
          tone: "error",
          text: error instanceof Error ? error.message : "Pesan gagal dimuat.",
        });
        setView("error");
      }
    },
    [token, onUnauthorized]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => load(true), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const visible = useMemo(
    () => messages.filter((message) => !message.is_hidden),
    [messages]
  );
  const hidden = useMemo(
    () => messages.filter((message) => message.is_hidden),
    [messages]
  );
  const rows = tab === "visible" ? visible : hidden;

  const moderate = async (message: AdminMessage) => {
    setBusyId(message.id);
    setNotice(null);

    try {
      const response = await fetch("/api/admin/messages", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: message.id, hidden: !message.is_hidden }),
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Status gagal diubah.");

      setMessages((current) =>
        current.map((row) =>
          row.id === message.id ? { ...row, is_hidden: Boolean(json.is_hidden) } : row
        )
      );
      setNotice({
        tone: "ok",
        text: json.is_hidden
          ? "Pesan disembunyikan dari dinding publik."
          : "Pesan tampil lagi di dinding publik.",
      });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Status gagal diubah.",
      });
    } finally {
      setBusyId("");
    }
  };

  const remove = async (message: AdminMessage) => {
    setBusyId(message.id);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/admin/messages?id=${encodeURIComponent(message.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Pesan gagal dihapus.");

      setMessages((current) => current.filter((row) => row.id !== message.id));
      setConfirmId("");
      setNotice({ tone: "ok", text: "Pesan terhapus dari database." });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Pesan gagal dihapus.",
      });
    } finally {
      setBusyId("");
    }
  };

  return (
    <section aria-labelledby="admin-messages-title" className="mt-16">
      <div className="flex flex-col gap-3 border-t-2 border-ink pt-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-label text-[11px] text-ink-70">Bagian 02</p>
          <h2
            id="admin-messages-title"
            className="mt-1 font-display text-[1.7rem] leading-tight font-semibold"
          >
            Pesan di dinding
          </h2>
        </div>
        <button
          type="button"
          onClick={() => load()}
          className="press inline-flex min-h-11 items-center justify-center self-start border-2 border-ink bg-paper px-4 text-sm font-medium text-ink shadow-print-sm hover:bg-sun"
        >
          Muat ulang
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Kelompok pesan"
        className="mt-6 flex flex-wrap items-end gap-2 border-b-2 border-ink"
      >
        {(
          [
            { id: "visible" as const, label: "Publik", count: visible.length },
            {
              id: "hidden" as const,
              label: "Disembunyikan",
              count: hidden.length,
            },
          ]
        ).map((item) => {
          const active = tab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`press -mb-0.5 min-h-11 border-2 border-ink px-3 text-sm font-medium ${
                active
                  ? "border-b-paper bg-paper text-ink"
                  : "translate-y-[1px] border-b-transparent bg-transparent text-ink-70 hover:text-ink"
              }`}
            >
              {item.label}
              <span className="ml-2 font-mono text-[11px] text-ink-70 tnum">
                {String(item.count).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm">
        {notice ? (
          <span
            className={
              notice.tone === "ok"
                ? "border-l-2 border-pine pl-3 text-pine"
                : "border-l-2 border-clay pl-3 text-clay"
            }
          >
            {notice.text}
          </span>
        ) : null}
      </p>

      {view === "loading" ? (
        <p className="font-mono text-[13px] text-ink-70">Memuat pesan.</p>
      ) : null}

      {view === "error" ? (
        <div className="border-l-2 border-clay pl-3">
          <p className="text-sm text-clay">Pesan belum bisa dimuat.</p>
          <button
            type="button"
            onClick={() => load()}
            className="press mt-3 inline-flex min-h-11 items-center border-2 border-ink bg-paper px-4 text-sm font-medium shadow-print-sm hover:bg-sun"
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {view === "ready" && rows.length === 0 ? (
        <div className="border-2 border-dashed border-ink/40 px-6 py-12 text-center">
          <p className="font-display text-xl text-ink">
            {tab === "visible" ? "Belum ada pesan publik." : "Tidak ada pesan tersembunyi."}
          </p>
          <p className="mt-1 text-sm text-ink-70">
            {tab === "visible"
              ? "Catatan baru dari buku tamu akan muncul di sini."
              : "Pesan yang kamu sembunyikan bisa ditampilkan lagi dari tab ini."}
          </p>
        </div>
      ) : null}

      {view === "ready" && rows.length > 0 ? (
        <ul className="mt-1">
          {rows.map((message) => (
            <li
              key={message.id}
              className="grid grid-cols-1 gap-3 border-b border-ink/25 py-5 sm:grid-cols-[9.5rem_1fr_auto] sm:gap-5"
            >
              <div>
                <p className="font-label text-[11px] text-ink-70">
                  {formatStamp(message.created_at)}
                </p>
                <p
                  className={`font-label mt-2 inline-block border px-1.5 py-0.5 text-[11px] ${
                    message.is_hidden
                      ? "border-clay text-clay"
                      : "border-pine text-pine"
                  }`}
                >
                  {message.is_hidden ? "Disembunyikan" : "Publik"}
                </p>
              </div>

              <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap text-ink">
                {message.message}
              </p>

              <div className="flex flex-wrap items-start gap-2 self-start">
                <button
                  type="button"
                  onClick={() => moderate(message)}
                  disabled={busyId === message.id}
                  className={`press min-h-11 border-2 border-ink px-3 text-sm font-medium shadow-print-sm disabled:cursor-not-allowed disabled:opacity-50 ${
                    message.is_hidden
                      ? "bg-paper text-ink hover:bg-pine hover:text-paper"
                      : "bg-paper text-ink hover:bg-sun"
                  }`}
                >
                  {busyId === message.id
                    ? "Menyimpan"
                    : message.is_hidden
                      ? "Tampilkan"
                      : "Sembunyikan"}
                </button>

                {confirmId === message.id ? (
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => remove(message)}
                      disabled={busyId === message.id}
                      className="press min-h-11 border-2 border-clay bg-clay px-3 text-sm font-medium text-paper disabled:opacity-50"
                    >
                      Yakin hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId("")}
                      className="min-h-11 px-2 text-sm text-ink-70 underline underline-offset-4 hover:text-ink"
                    >
                      Batal
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(message.id)}
                    className="press min-h-11 border-2 border-ink bg-paper px-3 text-sm font-medium text-ink shadow-print-sm hover:bg-clay hover:text-paper"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
