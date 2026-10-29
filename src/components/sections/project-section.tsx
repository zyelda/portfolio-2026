import { getGithubRepos } from "@/lib/github-fetcher";
import ProjectClientView, { Project } from "@/components/ui/project-card-client";
import { PlateHeader } from "@/components/ui/plate-header";

export default async function ProjectSection() {
  const rawData = await getGithubRepos();
  const projects = rawData as unknown as Project[];

  return (
    <section
      id="projects"
      className="paper-grain-ink on-ink relative bg-ink py-[var(--space-section)] text-paper"
    >
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 md:px-8">
        <PlateHeader
          tone="dark"
          plate="Karya"
          title="Yang sudah dibangun, apa adanya."
          standfirst={
            projects.length
              ? `${projects.length} repositori terbaru dari GitHub. Judul, bahasa, tanggal, dan tautan diambil langsung dari API. Buka detail untuk melihat Tech Stack dan link repositorinya.`
              : "Repositori diambil langsung dari GitHub. Kalau daftar ini kosong, API sedang tidak bisa dihubungi."
          }
        />

        <ProjectClientView projects={projects} />
      </div>
    </section>
  );
}
