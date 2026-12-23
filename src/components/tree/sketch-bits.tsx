import { cn } from "@/lib/utils";

export function Doodle({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden="true" data-ink="doodle" data-doodle={name} className={cn("pointer-events-none block", className)} />;
}

/* Garis krayon merah di bawah teks tautan; menebal saat tautannya disorot. */
export function Underline({ className }: { className?: string }) {
  return <span aria-hidden="true" data-ink="underline" className={cn("pointer-events-none absolute inset-x-0 bottom-[7px] h-1", className)} />;
}

export type Tech = { name: string; icon?: string };

export function TechGrid({ items, className }: { items: Tech[]; className?: string }) {
  return (
    <ul className={cn("grid", className)}>
      {items.map((item) => (
        <li key={item.name} className="flex flex-col items-center">
          {item.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img data-ink="icon" src={`/tech/${item.icon}.svg`} alt="" width={34} height={34} className="h-[34px] w-[34px] opacity-0" />
          ) : (
            <Doodle name="database" className="h-[34px] w-[34px]" />
          )}
          <span className="mt-0.5 text-[16px] leading-[20px] whitespace-nowrap">{item.name}</span>
        </li>
      ))}
    </ul>
  );
}
