import Image from "next/image";
import { CodingStats } from "@/components/coding-stats";
import { GalleryStrip } from "@/components/gallery-strip";
import MagneticSocials from "@/components/ui/magnetic-socials";
import { SpotifyNowPlaying } from "@/components/ui/spotify-now-playing";
import {
  LandscapeArt,
  ParallaxLandscape,
} from "@/components/motion/parallax-landscape";
import { TornEdgeVertical } from "@/components/ui/torn-edge-vertical";
import { mailtoHref } from "@/lib/content";

export default function HeroSection() {
  return (
    <section
      id="home"
      className="paper-grain-hero relative overflow-hidden bg-paper pt-[68px]"
    >
      {/* Lanskap desktop: hanya ilustrasi yang bergerak saat scroll. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[68px] right-0 bottom-0 z-0 hidden w-[64%] lg:block"
      >
        <ParallaxLandscape />
      </div>

      {/* Lembar kertas di kiri: menjaga teks tetap di atas bidang bersih. */}
      <div
        aria-hidden="true"
        className="paper-grain-hero absolute inset-y-0 left-0 z-[5] hidden w-[58%] bg-paper lg:block"
      >
        <TornEdgeVertical side="right" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="grid min-h-[calc(92vh-68px)] grid-cols-12 items-end gap-x-6">
          <div className="relative z-20 col-span-12 pt-20 pb-14 lg:col-span-7 lg:pt-28 lg:pb-24">
            <h1 className="type-display text-balance">
              coding ={" "}
              <span className="relative isolate inline-block">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-[0.08em] -z-10 h-[0.3em] bg-sun"
                />
                slow living
              </span>
            </h1>

            <p className="type-lede mt-9 text-ink-70">
              Saya Aditias Zulmatoriq, software engineer dari Mataram. Saya
              membangun aplikasi web, mulai dari database sampai tampilan,
              dengan fokus pada kode yang rapi, fitur yang berjalan dengan baik,
              dan pengalaman pengguna yang nyaman.
            </p>

            <div className="mt-10 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <a
                href="#projects"
                className="press inline-flex min-h-12 items-center justify-center border-2 border-ink bg-ink px-7 py-3 text-[15px] font-medium text-paper shadow-print hover:bg-pine"
              >
                Lihat repositori terbaru
              </a>
              <a
                href={mailtoHref("Brief proyek")}
                className="press inline-flex min-h-12 items-center justify-center border-2 border-ink bg-paper px-7 py-3 text-[15px] font-medium text-ink hover:bg-sun"
              >
                Kirim brief lewat email
              </a>
            </div>

            <div className="mt-12">
              <MagneticSocials />
            </div>
          </div>

          <div className="relative z-10 col-span-12 pb-12 lg:col-span-5 lg:pb-24">
            {/*
              Lanskap mobile berada di dalam kolom potret, bukan sebagai strip
              terpisah. Lapisan ini z-0 dan figure z-10, jadi gunung dan
              matahari tetap di belakang foto pada semua lebar layar.
            */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[-14%] bottom-0 z-0 h-[clamp(230px,32vh,330px)] lg:hidden"
            >
              <LandscapeArt sunOffset={380} />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-paper via-paper/70 to-transparent"
              />
            </div>

            <figure className="relative z-10 mx-auto w-[72%] max-w-[340px] rotate-[-1.5deg] border-2 border-ink bg-paper-warm p-3 shadow-print-lg sm:w-[58%] lg:mx-0 lg:ml-auto lg:w-full">
              <div className="relative aspect-[3/4] overflow-hidden bg-paper">
                <Image
                  src="/profile-duotone.webp"
                  alt="Potret Aditias Zulmatoriq memakai kaus putih di dalam ruangan"
                  fill
                  priority
                  sizes="(max-width: 640px) 72vw, (max-width: 1024px) 58vw, 340px"
                  className="object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="halftone pointer-events-none absolute inset-0 text-ink/25"
                />
              </div>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 left-6 z-20 h-6 w-24 -rotate-6 border border-ink/10 bg-sun/70"
                style={{
                  clipPath:
                    "polygon(2% 4%, 96% 0, 100% 88%, 94% 100%, 4% 96%, 0 16%)",
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 bottom-16 z-20 h-6 w-20 rotate-3 border border-ink/10 bg-sky/80"
                style={{
                  clipPath:
                    "polygon(4% 0, 100% 6%, 96% 94%, 2% 100%, 0 12%)",
                }}
              />

              <figcaption className="flex items-center justify-between gap-2 pt-3 font-label text-[11px] text-ink-70">
                <span>Potret</span>
                <span>2026</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>

      <div
        role="region"
        aria-label="Instrumen"
        className="relative z-20 border-y border-ink/20 bg-paper"
      >
        <div className="mx-auto max-w-[1200px] px-5 py-9 md:px-8 md:py-11">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <SpotifyNowPlaying />
            </div>
            <div className="min-w-0 lg:col-span-7">
              <CodingStats />
              <GalleryStrip />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
