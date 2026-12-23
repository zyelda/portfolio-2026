"use client";

import type { MouseEvent } from "react";
import { Board } from "../board";
import { Kid } from "../kid";
import { scene, setScene } from "../scene-store";

type Social = { name: string; href: string; handle: string };

/* Urutan sama dengan buah dan ikon yang digambar engine. */
const SOCIALS: Social[] = [
  { name: "GitHub", href: "https://github.com/zyelda", handle: "zyelda" },
  { name: "LinkedIn", href: "https://linkedin.com/in/aditias-zulmatoriq-5174752a6", handle: "Aditias Zulmatoriq" },
  { name: "Instagram", href: "https://instagram.com/zoelmatoriq", handle: "zoelmatoriq" },
  { name: "TikTok", href: "https://www.tiktok.com/@zoelmatoriq", handle: "zoelmatoriq" },
  { name: "Facebook", href: "https://www.facebook.com/share/1SMWFai5U2/", handle: "Facebook" },
];

const PICK_MS = 650;

/*
  Lima buah di lima dahan, masing-masing satu akun. Buah dan ikonnya digambar
  engine; di sini hanya tautan transparan seukuran buah dan nama akunnya.
  Klik biasa memetik buah: bergoyang, jatuh, lalu profilnya dibuka di tab baru. Klik dengan Ctrl, Cmd, Shift, atau tombol tengah tetap berlaku
  seperti tautan biasa.
*/
export function SocialBoards() {
  const pick = (index: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const href = SOCIALS[index].href;
    setScene({ pickIndex: index, pickAt: performance.now() });
    window.setTimeout(
      () => {
        const opened = window.open(href, "_blank");
        if (opened) opened.opener = null;
        else window.location.href = href;
      },
      scene.reduced ? 0 : PICK_MS
    );
  };

  return (
    <section aria-labelledby="sosial-judul" className="contents">
      <Board id="social" beat="social" as="header" className="w-[250px]">
        <h2 id="sosial-judul" data-ink="sign" data-nail="top" data-tilt="-2.5" data-swing="1" data-pivot="0.5 0.16" className="font-crayon flex h-[74px] items-end justify-center pb-3 text-[36px] leading-none">
          <Kid text="Sosial media" />
        </h2>
      </Board>
      <ul className="contents">
        {SOCIALS.map((s, i) => (
          <li key={s.name} className="contents">
            <Board id={`fruit${i}`} beat="social" className="w-[116px]">
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={pick(i)}
                aria-label={`${s.name}, ${s.handle}. Buka di tab baru`}
                className="flex h-[136px] w-full flex-col items-center justify-end rounded-[48%]"
              >
                <span data-ink="tag" data-seed={i} data-tilt={i % 2 ? 3 : -3} className="font-crayon px-2.5 py-1 text-[21px] leading-[23px]">
                  {s.name}
                </span>
              </a>
            </Board>
          </li>
        ))}
      </ul>
    </section>
  );
}
