import { cn } from "@/lib/utils";

/*
  Garis bawah sengaja tidak lurus. Dua goresan dengan ketebalan berbeda
  meniru pensil yang ditekan dua kali. Saat kursor berhenti atau tautan
  mendapat fokus, kedua goresan digambar berurutan dari kiri ke kanan lewat
  stroke-dashoffset, jadi terasa ditulis tangan, bukan diperbesar.
*/
export function SketchUnderline({
  active,
  className,
}: {
  active: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-active={active ? "true" : "false"}
      className={cn(
        "sketch-stroke pointer-events-none absolute inset-x-0 -bottom-[3px] h-[7px]",
        className
      )}
    >
      <svg
        viewBox="0 0 100 7"
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
        fill="none"
      >
        <path
          d="M1.2 4.5 C 16 2.7, 31 5.5, 47 3.6 S 76 2, 98.6 4"
          stroke="var(--clay)"
          strokeWidth="1.8"
          strokeLinecap="round"
          pathLength={1}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M2.4 5.8 C 21 4.5, 39 6.2, 56 4.9 S 82 3.7, 98 4.8"
          stroke="var(--clay)"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.55"
          pathLength={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}
