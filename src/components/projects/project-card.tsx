import type { CSSProperties } from "react";
import { twMerge } from "tailwind-merge";
import { type Project, transitionName } from "@/data/projects";
import { ProjectMedia } from "./project-media";

/**
 * A project tile that grows into its case study's hero. A plain <a> on
 * purpose: see projects.css.
 */
export function ProjectCard({
  project,
  featured = false,
  eyebrow,
  lateName = false,
  className,
}: {
  project: Project;
  /** The large tile: bigger type, tagline shown. */
  featured?: boolean;
  /** Small label above the name, e.g. "Next project". Defaults to the category. */
  eyebrow?: string;
  /**
   * Take the transition name only when leaving for this card's page (see
   * page-scripts.tsx). Use it for a card whose project also has a tile on
   * the landing page, such as "Next project".
   */
  lateName?: boolean;
  className?: string;
}) {
  const name = transitionName(project.slug);
  return (
    <a
      href={`/projects/${project.slug}`}
      className={twMerge(
        "project-card group relative block overflow-hidden rounded-2xl bg-[#0b0b12] isolate",
        "outline-none focus-visible:ring-2 focus-visible:ring-[#4D7C0F] focus-visible:ring-offset-2",
        className,
      )}
      style={lateName ? undefined : ({ viewTransitionName: name } as CSSProperties)}
      data-vt-name={lateName ? name : undefined}
      data-logo={project.logo ? "" : undefined}
    >
      <ProjectMedia
        project={project}
        className="transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04]"
      />

      {/* Scrim so the label reads over any footage */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

      <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-md transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 md:translate-y-1 md:group-hover:translate-y-0">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path d="M7 17 17 7M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>

      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-5 text-white md:p-6">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-white/70">
          {eyebrow ?? project.category}
        </span>
        <span
          className={twMerge(
            "font-bold tracking-tight",
            featured ? "text-3xl md:text-5xl" : "text-xl md:text-2xl",
          )}
        >
          {project.name}
        </span>
        {featured && (
          <span className="max-w-md text-sm text-white/80 md:text-base">
            {project.tagline}
          </span>
        )}
      </span>
    </a>
  );
}
