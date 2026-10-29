import { cn } from "@/lib/utils";

const TEETH = Array.from({ length: 41 }, (_, i) => {
  const y = 1000 - (i / 40) * 1000;
  const x = 11 + ((i * 37) % 14);
  return `${x},${y}`;
});

const TEAR = `M0,0 L0,1000 L${TEETH.join(" L")} Z`;

export function TornEdgeVertical({
  className,
  fill = "var(--paper)",
  side = "left",
}: {
  className?: string;
  fill?: string;
  side?: "left" | "right";
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-y-0 z-10 w-5",
        side === "left" ? "left-0" : "right-0 rotate-180",
        className
      )}
    >
      <svg
        viewBox="0 0 28 1000"
        preserveAspectRatio="none"
        className="h-full w-full"
        fill="none"
      >
        <path d={TEAR} fill={fill} />
      </svg>
    </div>
  );
}
