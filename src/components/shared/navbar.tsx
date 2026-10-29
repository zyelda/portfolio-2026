"use client";

import { useEffect, useRef, useState } from "react";
import { CommandMenu } from "@/components/command-menu";
import { MobileMenu } from "@/components/shared/mobile-menu";
import { SketchUnderline } from "@/components/ui/sketch-underline";
import { cn } from "@/lib/utils";

const LINKS = [
  { id: "projects", label: "Karya" },
  { id: "about", label: "Tentang" },
  { id: "guestbook", label: "Buku tamu" },
  { id: "contact", label: "Kontak" },
];

export default function Navbar() {
  const [openCommand, setOpenCommand] = useState(false);
  const [active, setActive] = useState("");
  const commandTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sections = LINKS.map((link) => document.getElementById(link.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: [0, 0.2, 0.5] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/30 bg-paper">
        <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-end gap-6 px-5 md:grid md:grid-cols-[1fr_auto_1fr] md:px-8">
          {/* Sisi kiri sengaja kosong. Nama sudah muncul di hero, jadi header
              tidak perlu mengulanginya sebagai wordmark. */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:col-start-2 md:block"
          >
            <ul className="flex items-center gap-9">
              {LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    aria-current={active === link.id ? "true" : undefined}
                    className={cn(
                      "group relative flex min-h-11 items-center py-2 text-[15px] text-ink transition-colors hover:text-clay",
                      active === link.id && "text-clay"
                    )}
                  >
                    {link.label}
                    <SketchUnderline active={active === link.id} />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center md:hidden">
            <MobileMenu />
          </div>
        </div>
      </header>

      <CommandMenu
        open={openCommand}
        setOpen={setOpenCommand}
        returnFocusRef={commandTriggerRef}
      />
    </>
  );
}
