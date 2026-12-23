"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Kid } from "@/components/tree/kid";
import { Doodle, Underline } from "@/components/tree/sketch-bits";
import { btn, inkLink } from "@/components/tree/ui";

const COLORS = ["#fff3a6", "#ffd6e0", "#d4eaff", "#dcf5cf"];
const TILTS = [-1.2, 0.9, -0.5, 1.3, -0.9];

/*
  Dua kelompok: catatan yang tampil di pohon dan yang disembunyikan. Yang
  perlu diputuskan pemilik situs hanya "boleh tampil" atau "jangan tampil".
*/

type AdminMessage = {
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
  onUnauthorized,
}: {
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
          cache: "no-store",
        });

        if (response.status === 401) {
          onUnauthorized();
          return;
        }

        const json = await response.json().catch(() => null);
        if (!response.ok) throw new Error(json?.error ?? "Catatan gagal dimuat.");

        setMessages(Array.isArray(json?.messages) ? json.messages : []);
        setView("ready");
      } catch (error) {
        setNotice({
          tone: "error",
          text: error instanceof Error ? error.message : "Catatan gagal dimuat.",
        });
        setView("error");
      }
    },
    [onUnauthorized]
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
        headers: { "Content-Type": "application/json" },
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
          ? "Catatan disembunyikan dari pohon."
          : "Catatan tampil lagi di pohon.",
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
        }
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Catatan gagal dihapus.");

      setMessages((current) => current.filter((row) => row.id !== message.id));
      setConfirmId("");
      setNotice({ tone: "ok", text: "Catatan dihapus." });
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Catatan gagal dihapus.",
      });
    } finally {
      setBusyId("");
    }
  };

  return (
    <section aria-labelledby="admin-messages-title" className="mt-12">
      <div data-ink="rule" aria-hidden="true" className="h-3" />
      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 id="admin-messages-title" className="font-crayon text-[40px] leading-[46px]">
          <Kid text="Catatan pengunjung" />
        </h2>
        <button type="button" onClick={() => load()} className={`${inkLink} text-[21px]`}>
          Muat ulang
          <Underline />
        </button>
      </div>

      <div role="group" aria-label="Kelompok catatan" className="mt-6 flex flex-wrap gap-4">
        {(
          [
            { id: "visible", label: "Tampil", count: visible.length },
            { id: "hidden", label: "Disembunyikan", count: hidden.length },
          ] as const
        ).map((item) => (
          <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => setTab(item.id)} data-ink="button" data-soft={tab === item.id ? undefined : ""} className={`${btn} px-5`}>
            {item.label} {item.count}
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" className="mt-5 min-h-7 text-[20px] leading-7">
        {notice ? <span className={notice.tone === "ok" ? "text-[#1f6b34]" : "text-[#a3261f]"}>{notice.text}</span> : null}
      </p>

      {view === "loading" ? <p className="font-crayon mt-4 text-[24px]">Memuat catatan</p> : null}

      {view === "error" ? (
        <button type="button" onClick={() => load()} data-ink="button" className={`${btn} mt-4`}>
          Coba lagi
        </button>
      ) : null}

      {view === "ready" && rows.length === 0 ? (
        <div className="mt-4 flex items-center gap-6">
          <Doodle name={tab === "visible" ? "star" : "cat"} className="h-[90px] w-[90px] shrink-0" />
          <p className="max-w-[40ch] text-[21px] leading-8">
            {tab === "visible" ? "Belum ada catatan. Tulisan pengunjung dari pohon akan muncul di sini." : "Tidak ada catatan yang disembunyikan."}
          </p>
        </div>
      ) : null}

      {view === "ready" && rows.length > 0 ? (
        <ul className="mt-6 grid grid-cols-1 items-start gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((message, i) => (
            <li key={message.id}>
              <article data-ink="note" data-seed={message.id} data-nail="top" data-color={COLORS[i % COLORS.length]} data-tilt={TILTS[i % TILTS.length]} className="px-6 pt-9 pb-5">
                <p className="text-[22px] leading-8 break-words whitespace-pre-wrap">{message.message}</p>
                <p className="mt-3 text-[17px] leading-6 text-[#4a443f]">
                  <time dateTime={message.created_at}>{formatStamp(message.created_at)}</time>
                </p>
              </article>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-5">
                <button type="button" onClick={() => moderate(message)} disabled={busyId === message.id} data-ink="button" data-soft className={`${btn} px-5`}>
                  {busyId === message.id ? "Menyimpan" : message.is_hidden ? "Tampilkan" : "Sembunyikan"}
                </button>
                {confirmId === message.id ? (
                  <>
                    <button type="button" onClick={() => remove(message)} disabled={busyId === message.id} data-ink="button" data-color="#f0a59e" data-base="#fde6e3" className={`${btn} px-5`}>
                      Ya, hapus
                    </button>
                    <button type="button" onClick={() => setConfirmId("")} className={`${inkLink} px-1 text-[20px]`}>
                      Batal
                      <Underline />
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setConfirmId(message.id)} className={`${inkLink} px-1 text-[20px]`}>
                    Hapus
                    <Underline />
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
