import { PlateHeader } from "@/components/ui/plate-header";
import { PaperReveal } from "@/components/motion/paper-reveal";
import { GrowingLandscape } from "@/components/motion/growing-landscape";
import { TechStackMemo } from "@/components/ui/tech-stack-memo";
import { Timeline } from "@/components/sections/timeline";

export default function AboutSection() {
  return (
    <section
      id="about"
      className="paper-grain relative overflow-hidden bg-paper py-[var(--space-section)]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 hidden w-3 bg-sky lg:block"
      />

      {/* Kontur lanskap jadi latar bagian ini, dibuka sekali saat masuk layar.
          Tepi atas dan bawah ditutup gradien kertas, bukan mask pada lapisan
          yang dianimasikan. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[82%]"
      >
        <div className="absolute inset-0 opacity-[0.22]">
          <GrowingLandscape className="h-full w-full" />
        </div>
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-paper to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-5 md:px-8">
        <PlateHeader
          plate="Tentang"
          title="Cara saya bekerja."
          standfirst="Saya menulis antarmuka dan sistem di baliknya, lalu menguji keduanya di layar kecil. Bagian ini menjelaskan kebiasaan kerja, alat yang saya pakai, dan perjalanan yang membentuknya."
        />

        <div className="grid grid-cols-12 gap-x-6 gap-y-[var(--space-block)]">
          <PaperReveal className="col-span-12 lg:col-span-7">
            <p className="type-letter type-letter-lead">
              Fokus saya ada di pengembangan web, terutama membangun aplikasi
              yang fungsional, rapi, dan mudah digunakan. Saya suka
              mengeksplorasi teknologi baru dan mencari cara untuk membuat
              proses pengembangan lebih efisien. Menurut saya, aplikasi yang
              bagus bukan cuma soal fitur yang berjalan, tetapi juga bagaimana
              setiap bagian saling terhubung dan memberikan pengalaman yang
              nyaman bagi penggunanya.
            </p>

            <p className="type-letter mt-[var(--space-copy)]">
              Di luar coding, saya juga suka mempelajari hal-hal baru dan
              mencoba berbagai pendekatan dalam menyelesaikan masalah. Buat
              saya, menjadi developer bukan cuma soal menulis kode yang bisa
              berjalan, tetapi juga memahami masalah yang ingin diselesaikan dan
              terus mencari cara untuk membuat hasilnya lebih baik.
            </p>

            <blockquote className="mt-14 max-w-[52ch] border-l-2 border-sun pl-6 font-display text-[clamp(1.35rem,2.4vw,1.75rem)] leading-[1.45] italic text-ink">
              &ldquo;Saya suka hal-hal yang sederhana, bekerja dengan baik, dan
              tidak perlu banyak penjelasan.&rdquo;
            </blockquote>
          </PaperReveal>

          <div className="col-span-12 sm:col-span-8 sm:col-start-3 lg:col-span-4 lg:col-start-9">
            <TechStackMemo />
          </div>
        </div>

        <div className="mt-[var(--space-block)]">
          <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/30 pb-3">
            <h3 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] leading-tight font-semibold text-ink">
              Riwayat
            </h3>
            <p className="font-label text-[11px] text-ink-70">
              2023 sampai sekarang
            </p>
          </div>

          <Timeline />
        </div>
      </div>
    </section>
  );
}
