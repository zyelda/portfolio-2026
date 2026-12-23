import { cn } from "@/lib/utils";

/*
  Judul yang ditulis huruf demi huruf: tiap huruf punya tiga posisi yang
  sedikit berbeda dan bergantian bersama goyangan garis gambar (data-boil).
  Pembaca layar mendapat teks utuhnya.
*/
function wobble(seed: number) {
  const v = Math.sin(seed * 91.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
}

export function Kid({ text, className }: { text: string; className?: string }) {
  let n = text.length;
  return (
    <span className={cn("kid", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="kid-ink">
        {text.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 ? " " : null}
            <span className="kid-word">
              {Array.from(word).map((letter, i) => {
                n += 1;
                const turn = wobble(n) * 9;
                const drop = wobble(n + 40) * 0.09;
                const style = Object.fromEntries(
                  [0, 1, 2].map((v) => [
                    `--k${v}`,
                    `rotate(${(turn + wobble(n + v * 17 + 3) * 4).toFixed(1)}deg) translateY(${(drop + wobble(n + v * 23 + 5) * 0.035).toFixed(3)}em)`,
                  ])
                );
                return (
                  <i key={i} style={style}>
                    {letter}
                  </i>
                );
              })}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
