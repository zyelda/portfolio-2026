"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { CONTACT_EMAIL } from "@/lib/content";

type Message = {
  role: "user" | "system";
  content: string;
};

/*
  Daftar pesan dipisah dan dimemo. Tanpa ini, setiap huruf yang diketik di
  kolom input memaksa semua balasan diurai ulang oleh ReactMarkdown.
*/
const ChatMessageList = memo(function ChatMessageList({
  messages,
  isLoading,
}: {
  messages: Message[];
  isLoading: boolean;
}) {
  return (
    <>
      {messages.map((msg, idx) => (
        <div
          key={`${msg.role}-${idx}`}
          className={
            msg.role === "user"
              ? "ml-auto max-w-[85%] border-2 border-ink bg-ink px-3 py-2 text-sm text-paper"
              : "max-w-[92%] border-l-2 border-clay bg-paper-warm px-3 py-2 text-sm text-ink"
          }
        >
          {msg.role === "user" ? (
            msg.content
          ) : (
            <div className="leading-relaxed [&>p]:mb-2 [&>p:last-child]:mb-0 [&>strong]:font-semibold [&>strong]:text-pine [&>ul]:list-disc [&>ul]:pl-4">
              <ReactMarkdown
                skipHtml
                allowedElements={["p", "strong", "em", "ul", "ol", "li", "a", "code"]}
                unwrapDisallowed
                urlTransform={(url) => (/^(https?:|mailto:)/i.test(url) ? url : "")}
                components={{
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="underline decoration-clay decoration-2 underline-offset-2"
                    >
                      {children}
                    </a>
                  ),
                }}
              >
                {msg.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
      ))}

      {isLoading ? (
        <p className="font-label text-[11px] text-ink-70" aria-live="polite">
          Mengetik
        </p>
      ) : null}
    </>
  );
});

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "system",
      content:
        "Halo. Saya asisten di halaman ini. Tanya soal pengalaman, proyek, atau cara menghubungi Toriq. Jawaban bisa salah, jadi periksa bagian yang relevan.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    launcherRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeChat();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, closeChat]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg }),
      });
      if (!res.ok) throw new Error("Gagal");
      const data = await res.json();

      setMessages((prev) => [...prev, { role: "system", content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "system",
          content: `Asisten sedang tidak bisa menjawab. Coba lagi, atau kirim email ke ${CONTACT_EMAIL}.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-4 z-[60] flex flex-col items-end sm:right-6 sm:bottom-6">
      {isOpen ? (
        <div
          id="chat-panel"
          role="region"
          aria-label="Asisten halaman"
          className="mb-3 flex h-[min(70vh,520px)] w-[min(92vw,380px)] flex-col border-2 border-ink bg-paper shadow-print-lg"
        >
          <div className="flex items-center justify-between gap-3 border-b border-ink/25 bg-paper-warm px-4 py-3">
            <div>
              <p className="font-display text-base leading-none font-semibold">
                Tanya halaman ini
              </p>
              <p className="font-label mt-1 text-[11px] text-ink-70">
                Asisten AI
              </p>
            </div>
            <button
              type="button"
              onClick={closeChat}
              className="press flex h-11 w-11 shrink-0 items-center justify-center border-2 border-ink bg-paper text-lg leading-none hover:bg-sun"
              aria-label="Tutup asisten"
            >
              &times;
            </button>
          </div>

          <div
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
            ref={scrollRef}
            aria-live="polite"
          >
            <ChatMessageList messages={messages} isLoading={isLoading} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-ink/25 bg-paper px-3 py-3"
          >
            <label htmlFor="chat-message" className="sr-only">
              Pesan untuk asisten
            </label>
            <div className="flex gap-2">
              <input
                id="chat-message"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                autoComplete="off"
                placeholder="Tulis pertanyaan"
                className="min-h-11 min-w-0 flex-1 border-2 border-ink bg-paper px-3 text-sm text-ink placeholder:text-ink-70 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-clay"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="press inline-flex min-h-11 shrink-0 items-center border-2 border-ink bg-ink px-4 text-sm font-medium text-paper hover:bg-pine disabled:cursor-not-allowed disabled:opacity-50"
              >
                Kirim
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? "chat-panel" : undefined}
        aria-label="Tanya asisten halaman"
        className="press inline-flex h-11 min-h-11 w-11 items-center justify-center gap-2 border-2 border-ink bg-paper px-0 font-label text-[11px] text-ink shadow-print-sm hover:bg-sun min-[360px]:w-auto min-[360px]:px-4"
      >
        <span aria-hidden="true" className="h-2 w-2 bg-clay" />
        <span className="hidden min-[360px]:inline">Tanya</span>
      </button>
    </div>
  );
}
