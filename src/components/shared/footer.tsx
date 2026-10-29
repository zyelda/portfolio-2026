import {
  FacebookMark,
  GithubMark,
  InstagramMark,
  LinkedinMark,
  TiktokMark,
} from "@/components/ui/brand-icons";
import { CONTACT_EMAIL, mailtoHref } from "@/lib/content";

const SOCIALS = [
  {
    label: "GitHub",
    href: "https://github.com/zyelda",
    Icon: GithubMark,
    tilt: "-rotate-2",
    tape: "bg-sun/60",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/aditias-zulmatoriq-5174752a6",
    Icon: LinkedinMark,
    tilt: "rotate-1",
    tape: "bg-sky/80",
  },
  {
    label: "Instagram",
    href: "https://instagram.com/zoelmatoriq",
    Icon: InstagramMark,
    tilt: "-rotate-1",
    tape: "bg-pine/25",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@zoelmatoriq?_r=1&_t=ZS-9AwxWlTiogG",
    Icon: TiktokMark,
    tilt: "rotate-2",
    tape: "bg-clay/20",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/share/1SMWFai5U2/",
    Icon: FacebookMark,
    tilt: "-rotate-2",
    tape: "bg-sage/70",
  },
];

export default function Footer() {
  return (
    <footer className="paper-grain relative border-t-2 border-ink bg-paper">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-14">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-display text-[1.6rem] leading-tight font-semibold text-ink">
              Aditias Zulmatoriq
            </p>
            <p className="type-note mt-2 text-ink-70">
              Software engineer di Mataram, Lombok.
            </p>

            <nav aria-label="Tautan sosial" className="mt-6">
              <ul className="flex flex-wrap items-center gap-3">
                {SOCIALS.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${social.label}, buka di tab baru`}
                      title={social.label}
                      className={`press relative flex h-12 w-12 items-center justify-center border border-ink/40 bg-paper-warm text-ink shadow-print-sm transition-colors hover:bg-sun ${social.tilt}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -top-1.5 left-1/2 h-3 w-8 -translate-x-1/2 rotate-2 border border-ink/10 ${social.tape}`}
                      />
                      <social.Icon className="h-5 w-5" />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            <a
              href={mailtoHref("Halo Aditias")}
              className="ink-underline inline-flex min-h-11 items-center text-[15px] text-ink hover:text-clay"
            >
              {CONTACT_EMAIL}
            </a>
            <a
              href="#home"
              className="ink-underline inline-flex min-h-11 items-center text-[15px] text-ink hover:text-clay"
            >
              Kembali ke atas
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-ink/20 pt-4 font-label text-[11px] text-ink-70 sm:flex-row sm:items-center sm:justify-between">
          <p>2026 / WITA</p>
          <p>Sumber data GitHub, WakaTime, Last.fm, Spotify</p>
          <p>Next.js, Tailwind CSS, motion</p>
        </div>
      </div>
    </footer>
  );
}
