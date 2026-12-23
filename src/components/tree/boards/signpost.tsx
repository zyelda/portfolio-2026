import { cn } from "@/lib/utils";
import { Board } from "../board";
import { Kid } from "../kid";

type Plank = { when: string; title: string; text: string; dir: "left" | "right"; tilt: number };

/* Yang paling baru di atas, seperti papan penunjuk arah: tujuan terdekat paling mudah dibaca. */
const PLANKS: Plank[] = [
  { when: "2026", title: "PKM GFT", text: "Insentif nasional, riset nanosatelit", dir: "right", tilt: -2.4 },
  { when: "Januari sampai Februari 2026", title: "Magang di PT Abi Group", text: "Website company profile, fullstack", dir: "left", tilt: 2 },
  { when: "2023 sampai sekarang", title: "Kuliah Informatika", text: "Universitas Mataram, aktif di HMIF", dir: "right", tilt: -1.4 },
];

/*
  Penanda jalan di kiri pohon. Tiangnya digambar engine tepat di tengah papan
  ini (x = 436 piksel). Setiap papan panah dipaku di tiang itu dan bergoyang
  sedikit di pakunya saat angin lewat.
*/
export function SignpostBoard() {
  return (
    <Board id="path" beat="path" as="section" labelledBy="pengalaman-judul" className="w-[872px] pb-4">
      <h2
        id="pengalaman-judul"
        data-ink="sign"
        data-nail="top"
        data-tilt="-2"
        data-swing="1"
        data-pivot="0.5 0.16"
        className="font-crayon mx-auto flex h-[72px] w-[252px] items-end justify-center pb-3 text-[38px] leading-none"
      >
        <Kid text="Pengalaman" />
      </h2>
      <ol className="mt-6 flex flex-col gap-6">
        {PLANKS.map((plank, i) => {
          const right = plank.dir === "right";
          return (
            <li
              key={plank.title}
              data-pan
              data-ink={right ? "plank-right" : "plank-left"}
              data-seed={i}
              data-tilt={plank.tilt}
              data-swing="1.3"
              data-pivot={right ? "0.09 0.5" : "0.91 0.5"}
              className={cn("relative w-[426px] py-4", right ? "ml-[398px] pr-[52px] pl-[70px]" : "ml-[48px] pr-[70px] pl-[56px]")}
            >
              <p className="text-[18px] leading-[22px] text-[#54290f]">{plank.when}</p>
              <h3 className="font-crayon text-[29px] leading-[32px]">
                <Kid text={plank.title} />
              </h3>
              <p className="mt-0.5 text-[20px] leading-[25px]">{plank.text}</p>
            </li>
          );
        })}
      </ol>
    </Board>
  );
}
