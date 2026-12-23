import type { Repo } from "@/lib/github-fetcher";
import { Board } from "../board";
import { Kid } from "../kid";
import { Doodle, Underline } from "../sketch-bits";
import { btn } from "../ui";

const GITHUB = "https://github.com/zyelda?tab=repositories";

function repoName(name: string) {
  const lower = name.replace(/-/g, " ").toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/*
  Kertas tulisan anak yang dipaku ke batang pohon. Seluruh kertas berayun
  di pakunya dan tepi bawahnya berkibar saat angin lewat; papan kecil
  "Semua repo" menggantung di bawahnya dan ikut berayun.
*/
export function RepoPaperBoard({ repos }: { repos: Repo[] }) {
  return (
    <Board id="repos" beat="repos" as="section" labelledBy="proyek-judul" className="w-[420px]">
      <div data-ink="group" data-swing="1.7" data-pivot="0.5 0.02" className="relative">
        <div data-ink="paper" data-ruled="102" data-gap="48" data-nail="left top right" data-flutter="9" className="relative px-9 pt-9 pb-8">
          <h2 id="proyek-judul" className="font-crayon text-[40px] leading-[48px]">
            <Kid text="Proyek GitHub" />
          </h2>
          {repos.length ? (
            <ul className="mt-[9px]">
              {repos.map((repo) => (
                <li key={repo.id} className="flex h-12 items-center justify-between gap-3">
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-crayon relative inline-flex min-h-12 items-center text-[27px] leading-none hover:text-[#a3261f]"
                  >
                    <Kid text={repoName(repo.name)} />
                    <Underline />
                    <span className="sr-only"> (buka repo di GitHub)</span>
                  </a>
                  {repo.language ? <span className="shrink-0 text-[20px] text-[#5d5650]">{repo.language}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[22px] leading-[48px]">Daftarnya belum bisa dimuat dari GitHub.</p>
          )}
          <Doodle name="star" className="absolute top-[26px] right-[34px] h-11 w-11" />
        </div>
        <span aria-hidden="true" data-ink="strings" className="mx-auto block h-6 w-[190px]" />
        <p className="text-center">
          <a href={GITHUB} target="_blank" rel="noopener noreferrer" data-ink="sign" data-tilt="1.4" className={btn}>
            Semua repo
          </a>
        </p>
      </div>
    </Board>
  );
}
