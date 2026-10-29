import { PlateHeader } from "@/components/ui/plate-header";
import { EnvelopeIcon } from "@/components/ui/field-icons";
import { WhatsappMark } from "@/components/ui/brand-icons";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/content";

export default function ContactSection() {
  return (
    <section
      id="contact"
      className="paper-grain relative bg-paper py-[var(--space-section)]"
    >
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="grid grid-cols-12 gap-x-6 gap-y-16">
          <div className="col-span-12 lg:col-span-7">
            <PlateHeader
              plate="Kontak"
              title="Ceritakan yang sedang kamu bangun."
              standfirst="Untuk urusan kerja, email adalah jalur tercepat. Untuk sapaan singkat, buku tamu di atas selalu terbuka."
            />

            <a
              href={mailtoHref("Halo Aditias")}
              className="ink-underline inline-flex min-h-11 max-w-full items-center gap-3 font-display text-[clamp(1.4rem,3.2vw,2.5rem)] leading-tight font-semibold break-all text-ink hover:text-clay"
            >
              <EnvelopeIcon className="hidden h-7 w-7 shrink-0 sm:block" />
              {CONTACT_EMAIL}
            </a>

            <p className="type-body mt-10 max-w-[52ch] text-ink-70">
              Saya biasanya membalas dari Mataram pada jam WITA. Sebutkan
              tenggat dan konteks proyeknya di baris pertama.
            </p>
          </div>

          <div className="col-span-12 lg:col-span-4 lg:col-start-9">
            <p className="font-label border-b border-ink/30 pb-3 text-[11px] text-ink-70">
              Jalur lain
            </p>

            <dl className="mt-1">
              <div className="border-b border-ink/15 py-4 last:border-0">
                <dt className="font-label flex items-center gap-2.5 text-[11px] text-ink-70">
                  <WhatsappMark className="h-4 w-4 shrink-0 text-pine" />
                  WhatsApp
                </dt>
                <dd className="mt-2">
                  <a
                    href="https://wa.me/6285237949283"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center text-[15px] break-all text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:text-clay hover:decoration-clay"
                  >
                    +62 852-3794-9283
                  </a>
                </dd>
              </div>
            </dl>

            <p className="mt-6 font-label text-[11px] text-ink-70">
              Mataram, Lombok / WITA (UTC+8)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
