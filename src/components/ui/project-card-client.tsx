"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ArrowIcon, BranchIcon } from "@/components/ui/field-icons";

export interface Project {
  id: number;
  title: string;
  tech_stack: string[];
  repo_link: string;
  demo_link?: string | null;
  stars?: number;
  last_updated?: string;
  image_url?: string | null;
  topics?: string[];
}

function ProjectPlate({
  project,
  index,
  narrow,
  onOpen,
}: {
  project: Project;
  index: number;
  narrow: boolean;
  onOpen: (project: Project, trigger: HTMLButtonElement) => void;
}) {
  const [active, setActive] = useState(false);
  const reduced = useReducedMotion();

  return (
    <article
      className={[
        "relative col-span-12 border-t border-paper/25 pt-[var(--space-item)]",
        narrow ? "lg:col-span-5 lg:col-start-8 lg:mt-[var(--space-block)]" : "lg:col-span-7",
      ].join(" ")}
    >
      <motion.div
        className="relative"
        animate={active && !reduced ? "hover" : "rest"}
        variants={{
          rest: { x: 0, y: 0 },
          hover: { x: -3, y: -3 },
        }}
        transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
        onHoverStart={() => setActive(true)}
        onHoverEnd={() => setActive(false)}
        onFocusCapture={() => setActive(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setActive(false);
          }
        }}
      >
        {/* Halftone terakota muncul dari kanan: warna kedua saat kertas digeser. */}
        <motion.span
          aria-hidden="true"
          className="halftone-lg pointer-events-none absolute inset-y-0 right-0 w-2/5 text-clay"
          style={{
            maskImage: "linear-gradient(to left, black, transparent)",
            WebkitMaskImage: "linear-gradient(to left, black, transparent)",
          }}
          animate={{ opacity: active ? 0.55 : 0, x: active ? 0 : 12 }}
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        />

        <div className="relative grid grid-cols-12 items-baseline gap-x-5 gap-y-5">
          <p className="font-label col-span-2 text-[11px] text-paper/60 md:col-span-1">
            {String(index + 1).padStart(2, "0")}
          </p>

          <div className="col-span-10 md:col-span-11">
            <h3 className="type-plate text-paper lowercase first-letter:uppercase">
              {project.title}
            </h3>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-paper/15 pt-4 font-label text-[11px] text-paper/60">
              <span>
                {project.tech_stack?.length
                  ? project.tech_stack.join(" / ")
                  : "Bahasa tidak tercatat"}
              </span>
              {project.last_updated ? (
                <span className="tnum">Diperbarui {project.last_updated}</span>
              ) : null}
              {typeof project.stars === "number" && project.stars > 0 ? (
                <span>{project.stars} bintang di GitHub</span>
              ) : null}
              <span className="ml-auto inline-flex items-center gap-2 text-paper underline decoration-sun decoration-2 underline-offset-4">
                Buka detail
                <ArrowIcon className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={(event) => onOpen(project, event.currentTarget)}
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-sun"
          aria-label={`Buka detail proyek ${project.title}`}
        />
      </motion.div>
    </article>
  );
}

export default function ProjectClientView({ projects }: { projects: Project[] }) {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  if (!projects.length) {
    return (
      <div className="border-y border-paper/25 py-14">
        <div className="flex items-start gap-4">
          <BranchIcon className="mt-1 h-6 w-6 text-paper/60" />
          <p className="type-body max-w-[52ch] text-paper/75">
            GitHub tidak bisa dihubungi saat ini. Repositori lengkap tetap bisa
            dibuka langsung di profil GitHub.
          </p>
        </div>
        <a
          href="https://github.com/zyelda"
          target="_blank"
          rel="noopener noreferrer"
          className="press mt-8 inline-flex min-h-11 items-center gap-2 border-2 border-paper px-5 py-2 text-[15px] font-medium text-paper hover:bg-sun hover:text-ink"
        >
          Buka github.com/zyelda
          <ArrowIcon className="h-4 w-4" />
        </a>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-12 gap-x-6">
        {projects.map((project, index) => (
          <ProjectPlate
            key={project.id}
            project={project}
            index={index}
            narrow={index % 2 !== 0}
            onOpen={(item, trigger) => {
              triggerRef.current = trigger;
              setSelectedProject(item);
            }}
          />
        ))}
      </div>

      <Dialog
        open={!!selectedProject}
        onOpenChange={(open) => !open && setSelectedProject(null)}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            if (!triggerRef.current) return;
            event.preventDefault();
            triggerRef.current.focus();
          }}
          className="flex max-h-[88vh] w-full max-w-3xl flex-col gap-0 overflow-hidden border-2 border-ink bg-paper p-0 text-ink shadow-print-lg [&>button]:hidden"
        >
          <VisuallyHidden>
            <DialogTitle>{selectedProject?.title}</DialogTitle>
            <DialogDescription>
              Detail proyek {selectedProject?.title}
            </DialogDescription>
          </VisuallyHidden>

          {selectedProject ? (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-ink/25 bg-paper-warm px-6 py-5 md:px-8">
                <div className="min-w-0">
                  <p className="font-label text-[11px] text-ink-70">
                    Repositori GitHub / {selectedProject.last_updated}
                  </p>
                  <p className="mt-2 truncate font-display text-xl font-semibold lowercase first-letter:uppercase">
                    {selectedProject.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="press flex h-12 w-12 shrink-0 items-center justify-center border-2 border-ink bg-paper text-lg leading-none hover:bg-sun"
                  aria-label="Tutup detail proyek"
                >
                  &times;
                </button>
              </div>

              <div className="overflow-y-auto px-6 py-8 md:px-9 md:py-10">
                <div className="grid grid-cols-1 gap-9 sm:grid-cols-2">
                  <div>
                    <h4 className="font-label border-b border-ink/25 pb-2 text-[11px] text-ink-70">
                      Tech Stack
                    </h4>
                    <p className="type-detail mt-3">
                      {selectedProject.tech_stack?.length
                        ? selectedProject.tech_stack.join(", ")
                        : "Tidak tercatat"}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-label border-b border-ink/25 pb-2 text-[11px] text-ink-70">
                      Repositori
                    </h4>
                    <p className="type-detail mt-3">
                      {selectedProject.last_updated
                        ? `Terakhir diperbarui ${selectedProject.last_updated}.`
                        : "Tanggal pembaruan tidak tercatat."}
                    </p>
                  </div>
                </div>

                <div className="mt-10 flex flex-col gap-3 border-t border-ink/25 pt-6 sm:flex-row">
                  <a
                    href={selectedProject.repo_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press inline-flex min-h-11 flex-1 items-center justify-center gap-2 border-2 border-ink bg-ink px-4 py-2 text-[15px] font-medium text-paper hover:bg-pine"
                  >
                    Baca kodenya
                    <ArrowIcon className="h-4 w-4" />
                  </a>
                  {selectedProject.demo_link ? (
                    <a
                      href={selectedProject.demo_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press inline-flex min-h-11 flex-1 items-center justify-center gap-2 border-2 border-ink bg-paper px-4 py-2 text-[15px] font-medium hover:bg-sun"
                    >
                      Buka situsnya
                      <ArrowIcon className="h-4 w-4" />
                    </a>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
