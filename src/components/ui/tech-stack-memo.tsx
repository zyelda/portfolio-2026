import { SealIcon } from "@/components/ui/field-icons";
import { TechMark } from "@/components/ui/tech-icons";

const GROUPS = [
  {
    label: "Languages",
    items: ["TypeScript", "JavaScript", "PHP", "SQL"],
  },
  {
    label: "Frontend",
    items: ["Next.js", "React", "Tailwind CSS"],
  },
  {
    label: "Backend",
    items: ["Node.js", "Laravel", "Hapi.js", "Prisma"],
  },
  {
    label: "Database & Cloud",
    items: ["PostgreSQL", "Supabase", "AWS EC2", "S3", "IAM"],
  },
  {
    label: "Tools",
    items: ["Git", "Docker", "Postman"],
  },
  {
    label: "Currently Exploring",
    items: ["Swift", "iOS Development"],
  },
];

/*
  Basis ditulis sebagai memo yang ditempel, bukan kartu samping. Logo asli
  dipakai supaya alat langsung dikenali, lalu diredam menjadi satu tinta agar
  tidak bersaing dengan foto dan lanskap.
*/
export function TechStackMemo() {
  return (
    <aside aria-labelledby="tech-stack-title" className="relative lg:-rotate-[1.1deg]">
      <span
        aria-hidden="true"
        className="absolute -top-3 left-7 z-10 h-6 w-24 -rotate-6 border border-ink/10 bg-sun/45"
      />
      <span
        aria-hidden="true"
        className="absolute -top-3 right-8 z-10 h-6 w-20 rotate-3 border border-ink/10 bg-sky/70"
      />

      <div className="paper-grain border border-ink/30 bg-paper-warm px-5 py-6 shadow-print sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <p className="font-label text-[11px] text-ink-70">Basis</p>
          <SealIcon className="h-4 w-4 text-clay" />
        </div>

        <h3
          id="tech-stack-title"
          className="mt-2 font-display text-[1.75rem] leading-tight font-semibold text-ink"
        >
          Tech Stack
        </h3>

        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-0 sm:grid-cols-2 lg:grid-cols-1">
          {GROUPS.map((group) => (
            <div
              key={group.label}
              className="border-b border-dashed border-ink/20 py-3 last:border-b-0"
            >
              <dt className="font-label text-[11px] text-ink-70">
                {group.label}
              </dt>
              <dd className="mt-2">
                <ul className="flex flex-wrap gap-x-3 gap-y-2">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="inline-flex items-center gap-1.5 text-[14px] leading-none text-ink"
                    >
                      <TechMark name={item} />
                      <span className="whitespace-nowrap">{item}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 border-t border-ink/30 pt-4">
          <p className="text-[15px] leading-relaxed text-ink">Mataram, Lombok</p>
          <p className="mt-1 font-label text-[11px] text-ink-70">
            Terbuka untuk magang dan freelance
          </p>
        </div>
      </div>
    </aside>
  );
}
