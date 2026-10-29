"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/content";

const LINKS = [
  { id: "projects", label: "Karya", note: "Repositori terbaru" },
  { id: "about", label: "Tentang", note: "Cara saya bekerja" },
  { id: "guestbook", label: "Buku tamu", note: "Tinggalkan pesan" },
  { id: "contact", label: "Kontak", note: "Email dan pesan" },
];

/*
  Portal hanya bisa dipasang setelah dokumen tersedia. useSyncExternalStore
  memberi nilai false di server dan true di klien tanpa setState di dalam
  effect, sehingga tidak ada hydration mismatch dan tidak ada render ganda.
*/
const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const shouldReturnFocus = useRef(false);
  const reduced = useReducedMotion();
  const mounted = useMounted();

  useEffect(() => {
    if (!open) return;

    const update = () =>
      setTime(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Makassar",
        })
      );
    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, [open]);

  useEffect(() => {
    if (!open) {
      if (shouldReturnFocus.current) {
        shouldReturnFocus.current = false;
        triggerRef.current?.focus({ preventScroll: true });
      }
      return;
    }

    shouldReturnFocus.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLElement>("[data-menu-first]")?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])'
        )
      ).filter((node) => node.offsetParent !== null);

      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const items = reduced
    ? { hidden: {}, show: {} }
    : {
        hidden: {},
        show: { transition: { staggerChildren: 0.055, delayChildren: 0.12 } },
      };

  const item = reduced
    ? { hidden: {}, show: {} }
    : {
        hidden: { y: 18 },
        show: {
          y: 0,
          transition: { duration: 0.34, ease: [0.2, 0.8, 0.2, 1] as const },
        },
      };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-index"
        aria-haspopup="dialog"
        className="press flex h-12 w-12 items-center justify-center border-2 border-ink bg-paper text-ink shadow-print-sm hover:bg-sun md:hidden"
      >
        <span className="sr-only">Buka indeks</span>
        <span aria-hidden="true" className="relative block h-4 w-6">
          <span className="absolute inset-x-0 top-0.5 h-0.5 bg-ink" />
          <span className="absolute inset-x-1 top-[9px] h-0.5 bg-ink" />
          <span className="absolute inset-x-0 top-[17px] h-0.5 bg-ink" />
        </span>
      </button>

      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  key="mobile-index"
                  className="fixed inset-0 z-[70] md:hidden"
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.22 }}
                >
                  <motion.div
                    aria-hidden="true"
                    className="absolute inset-0 bg-paper"
                    initial={reduced ? false : { y: "-4%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "-3%" }}
                    transition={{
                      duration: reduced ? 0 : 0.34,
                      ease: [0.2, 0.8, 0.2, 1],
                    }}
                  />

                  <div
                    ref={panelRef}
                    id="mobile-index"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Indeks"
                    className="relative flex h-full flex-col"
                  >
                    <div className="flex items-center justify-end px-5 pt-4">
                      <button
                        type="button"
                        data-menu-first
                        onClick={() => setOpen(false)}
                        className="press relative flex h-12 w-12 items-center justify-center border-2 border-ink bg-paper text-ink shadow-print-sm hover:bg-sun"
                      >
                        <span className="sr-only">Tutup indeks</span>
                        <span
                          aria-hidden="true"
                          className="relative block h-5 w-5"
                        >
                          <span className="absolute top-1/2 left-0 h-0.5 w-5 -translate-y-1/2 rotate-45 bg-ink" />
                          <span className="absolute top-1/2 left-0 h-0.5 w-5 -translate-y-1/2 -rotate-45 bg-ink" />
                        </span>
                      </button>
                    </div>

                    <motion.nav
                      aria-label="Navigasi indeks"
                      className="flex-1 overflow-y-auto px-5 pt-10"
                      variants={items}
                      initial={reduced ? false : "hidden"}
                      animate="show"
                    >
                      <p className="font-label text-[11px] text-ink-70">
                        Empat bagian
                      </p>
                      <ul className="mt-5">
                        {LINKS.map((link, index) => (
                          <motion.li
                            key={link.id}
                            variants={item}
                            className="border-b border-ink/25"
                          >
                            <a
                              href={`#${link.id}`}
                              onClick={() => setOpen(false)}
                              className="group flex min-h-[68px] items-center gap-4 py-3"
                            >
                              <span className="font-label w-6 shrink-0 text-[11px] text-clay">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <span className="type-plate flex-1">
                                {link.label}
                              </span>
                              <span className="font-label hidden text-[11px] text-ink-70 min-[380px]:block">
                                {link.note}
                              </span>
                            </a>
                          </motion.li>
                        ))}
                      </ul>

                      <motion.div variants={item} className="mt-12">
                        <p className="font-label text-[11px] text-ink-70">
                          Surat langsung
                        </p>
                        <a
                          href={mailtoHref("Brief proyek")}
                          onClick={() => setOpen(false)}
                          className="ink-underline mt-3 inline-flex min-h-11 items-center text-[15px] break-all text-ink"
                        >
                          {CONTACT_EMAIL}
                        </a>
                      </motion.div>
                    </motion.nav>

                    <motion.div
                      className="border-t border-ink/25 px-5 pt-5 pb-10"
                      initial={reduced ? false : { y: 10 }}
                      animate={{ y: 0 }}
                      transition={{ delay: reduced ? 0 : 0.34, duration: 0.3 }}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-label text-[11px] text-ink-70">
                          Mataram {time} WITA
                        </p>
                        <p className="font-label text-[11px] text-ink-70">
                          8°35&apos;S 116°07&apos;E
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </>
  );
}
