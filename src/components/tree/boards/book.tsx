import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Board } from "../board";
import type { PageId } from "../engine/book";
import { PAGE_H, PAGE_W } from "../engine/world";
import { Kid } from "../kid";
import { Doodle, TechGrid, type Tech } from "../sketch-bits";
import type { BeatId } from "../timeline";

const STACK: Tech[] = [
  { name: "TypeScript", icon: "typescript" },
  { name: "JavaScript", icon: "javascript" },
  { name: "PHP", icon: "php" },
  { name: "Next.js", icon: "nextjs" },
  { name: "React", icon: "react" },
  { name: "Tailwind", icon: "tailwindcss" },
  { name: "Node.js", icon: "nodejs" },
  { name: "Laravel", icon: "laravel" },
  { name: "Hapi.js", icon: "hapi" },
  { name: "Prisma", icon: "prisma" },
  { name: "PostgreSQL", icon: "postgresql" },
  { name: "SQL" },
  { name: "Supabase", icon: "supabase" },
  { name: "AWS EC2", icon: "aws-ec2" },
  { name: "AWS S3", icon: "aws-s3" },
  { name: "Git", icon: "git" },
  { name: "Docker", icon: "docker" },
  { name: "Postman", icon: "postman" },
];

const LEARNING: Tech[] = [
  { name: "Swift", icon: "swift" },
  { name: "iOS", icon: "apple" },
];

/* Satu halaman buku. Kertas, garis, dan spiralnya digambar engine; di sini hanya tulisannya. */
function Page({ page, side, beat, children }: { page: PageId; side: "left" | "right"; beat: BeatId; children: ReactNode }) {
  return (
    <div
      data-ink="page"
      data-page={page}
      data-pivot={side === "left" ? "1 0" : "0 0"}
      data-beat={beat}
      className={cn("absolute top-0", side === "left" ? "left-0 origin-top-right" : "origin-top-left")}
      style={{ width: PAGE_W, height: PAGE_H, left: side === "left" ? 0 : PAGE_W }}
    >
      {children}
    </div>
  );
}

/*
  Buku yang dibawa anak: dua halaman berdampingan selebar 800 piksel. Urutan
  DOM mengikuti urutan baca: sampul, foto, tentang saya, pendidikan, tech stack.
  Baris teks 34 piksel, sama dengan jarak garis buku yang digambar di kanvas.
*/
export function BookBoard() {
  return (
    <Board id="book" beat="book" as="section" labelledBy="buku-nama" style={{ width: PAGE_W * 2, height: PAGE_H }}>
      <div aria-hidden="true" data-pan className="pointer-events-none absolute top-0 left-0" style={{ width: PAGE_W, height: PAGE_H }} />
      <div aria-hidden="true" data-pan className="pointer-events-none absolute top-0" style={{ width: PAGE_W, height: PAGE_H, left: PAGE_W }} />

      <Page page="cover" side="right" beat="book">
        <div data-ink="tag" data-tilt="-3" className="absolute inset-x-[52px] top-[92px] px-5 py-7 text-center">
          <h1 id="buku-nama" tabIndex={-1} className="font-crayon text-[46px] leading-[1.02]">
            <Kid text="Aditias Zulmatoriq" />
          </h1>
          <p className="mt-3 text-[23px] leading-tight">Software engineer</p>
        </div>
        <Doodle name="tree" className="absolute bottom-[42px] left-[136px] h-[130px] w-[130px]" />
      </Page>

      <Page page="photo" side="left" beat="book">
        <div data-ink="paper" data-color="#ffffff" data-tilt="-3" className="absolute top-[58px] left-[72px] h-[372px] w-[262px]">
          <div data-ink="picture" data-focus="0" className="absolute top-[14px] left-[14px] h-[318px] w-[234px]">
            <Image src="/profile-duotone.webp" alt="Foto Aditias Zulmatoriq" width={899} height={1600} sizes="260px" loading="eager" className="h-full w-full object-cover object-top opacity-0" />
          </div>
          <span aria-hidden="true" data-ink="tape" data-tilt="-5" className="absolute -top-[14px] left-[78px] h-[30px] w-[104px]" />
        </div>
        <p className="font-crayon absolute top-[446px] left-[150px] -rotate-3 text-[30px] leading-none">
          <Kid text="Ini saya" />
        </p>
        <Doodle name="star" className="absolute top-[452px] left-[64px] h-[46px] w-[46px]" />
      </Page>

      <Page page="about" side="right" beat="book">
        <div className="absolute top-[60px] right-[30px] left-[62px] text-[22px] leading-[34px]">
          <h2 className="font-crayon flex h-[34px] items-end text-[40px] leading-[34px]">
            <Kid text="Tentang saya" />
          </h2>
          <p className="mt-[34px]">Halo, saya Toriq. Software engineer dari Mataram, Lombok.</p>
          <p className="mt-[34px]">Saya membangun aplikasi web, dari database sampai tampilan.</p>
          <p className="relative mt-[34px]">
            <span aria-hidden="true" data-ink="marker" className="absolute -inset-x-1 inset-y-0" />
            <span className="relative">Sedang terbuka untuk magang dan proyek lepas.</span>
          </p>
        </div>
        <Doodle name="sun" className="absolute top-[14px] right-[22px] h-[64px] w-[64px]" />
      </Page>

      <Page page="study" side="left" beat="study">
        <div className="absolute top-[60px] right-[34px] left-[66px] text-[22px] leading-[34px]">
          <h2 className="font-crayon flex h-[34px] items-end text-[40px] leading-[34px]">
            <Kid text="Pendidikan" />
          </h2>
          <p className="font-crayon mt-[34px] text-[26px]">Universitas Mataram</p>
          <p>S1 Teknik Informatika</p>
          <p>2023 sampai sekarang</p>
          <p className="relative w-fit">
            <span aria-hidden="true" data-ink="marker" className="absolute -inset-x-1 inset-y-0" />
            <span className="relative">IPK 3,61 dari 4,00</span>
          </p>
          <h3 className="font-crayon mt-[34px] text-[26px]">Sedang belajar</h3>
          <TechGrid items={LEARNING} className="mt-2 w-[150px] grid-cols-2" />
        </div>
        <Doodle name="flower" className="absolute right-[34px] bottom-[34px] h-[92px] w-[92px]" />
      </Page>

      <Page page="stack" side="right" beat="study">
        <div className="absolute top-[60px] right-[22px] left-[58px]">
          <h2 className="font-crayon flex h-[34px] items-end text-[40px] leading-[34px]">
            <Kid text="Tech stack" />
          </h2>
          <TechGrid items={STACK} className="mt-[22px] grid-cols-3 gap-y-[9px]" />
        </div>
      </Page>
    </Board>
  );
}
