import { SketchUnderline } from "@/components/ui/sketch-underline";

const socials = [
  {
    label: "GitHub",
    href: "https://github.com/zyelda",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/aditias-zulmatoriq-5174752a6",
  },
  {
    label: "Instagram",
    href: "https://instagram.com/zoelmatoriq",
  },
];

export default function MagneticSocials() {
  return (
    <nav aria-label="Tautan lainnya">
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {socials.map((social) => (
          <li key={social.label}>
            <a
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex min-h-11 items-center font-label text-[11px] text-ink transition-colors hover:text-clay"
            >
              {social.label}
              <SketchUnderline
                active
                className="opacity-60 group-hover:opacity-100 group-focus-visible:opacity-100"
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
