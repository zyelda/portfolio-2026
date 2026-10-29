"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { mailtoHref } from "@/lib/content"

interface CommandMenuProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  returnFocusRef: React.MutableRefObject<HTMLElement | null>;
}

const SECTIONS = [
  { id: "home", label: "Beranda" },
  { id: "projects", label: "Karya" },
  { id: "about", label: "Tentang" },
  { id: "certificates", label: "Kredensial" },
  { id: "guestbook", label: "Buku tamu" },
  { id: "contact", label: "Kontak" },
]

export function CommandMenu({ open, setOpen, returnFocusRef }: CommandMenuProps) {
  const router = useRouter()
  const pathname = usePathname()

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        if (!open) {
          returnFocusRef.current = document.activeElement as HTMLElement | null
        }
        setOpen(!open)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [open, setOpen, returnFocusRef])

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false)
    command()
  }, [setOpen])

  const scrollToSection = (id: string) => {
    if (pathname === "/") {
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: "smooth" })
      }
    } else {
      router.push(`/#${id}`)
    }
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Indeks halaman"
      description="Lompat ke bagian portofolio"
      showCloseButton={false}
      className="border-2 border-ink bg-paper shadow-print-lg"
      onCloseAutoFocus={(event) => {
        const target = returnFocusRef.current;
        if (!target) return;
        event.preventDefault();
        returnFocusRef.current = null;
        target.focus();
      }}
    >
      <div className="flex items-center justify-between border-b border-ink/25 px-4 py-3">
        <p className="font-label text-[11px] text-ink-70">Indeks</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="font-label -my-2 min-h-11 px-2 text-[11px] text-ink underline decoration-clay decoration-2 underline-offset-4 md:hidden"
        >
          Tutup
        </button>
        <p className="font-label hidden text-[11px] text-ink-70 md:block">
          Esc untuk menutup
        </p>
      </div>

      <CommandInput
        aria-label="Cari bagian"
        placeholder="Cari bagian"
        className="text-ink placeholder:text-ink-70"
      />

      <CommandList className="max-h-[70vh] py-1">
        <CommandEmpty className="px-4 py-8 text-center text-sm text-ink-70">
          Tidak ada bagian yang cocok.
        </CommandEmpty>

        <CommandGroup heading="Bagian">
          {SECTIONS.map((section) => (
            <CommandItem
              key={section.id}
              onSelect={() => runCommand(() => scrollToSection(section.id))}
              className="min-h-11 cursor-pointer border-b border-ink/10 px-4 font-display text-base last:border-0 data-[selected=true]:bg-sun data-[selected=true]:text-ink"
            >
              {section.label}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Langsung">
          <CommandItem
            onSelect={() =>
              runCommand(() => {
                window.location.href = mailtoHref()
              })
            }
            className="min-h-11 cursor-pointer px-4 data-[selected=true]:bg-sun data-[selected=true]:text-ink"
          >
            Kirim email
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runCommand(() => {
                window.open("https://github.com/zyelda", "_blank")
              })
            }
            className="min-h-11 cursor-pointer px-4 data-[selected=true]:bg-sun data-[selected=true]:text-ink"
          >
            Buka GitHub
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
