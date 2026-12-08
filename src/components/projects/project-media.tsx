import type { CSSProperties } from "react";
import { twMerge } from "tailwind-merge";
import type { Project } from "@/data/projects";

/**
 * The moving picture for a project: its looping video when it has one,
 * otherwise its poster, otherwise an animated gradient from its palette.
 * Fills its (relatively positioned) parent.
 */
export function ProjectMedia({
  project,
  className,
}: {
  project: Project;
  className?: string;
}) {
  const base = twMerge("absolute inset-0 h-full w-full object-cover", className);

  if (project.video) {
    return (
      <video
        className={base}
        src={project.video}
        poster={project.poster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        data-sync-video
      />
    );
  }

  if (project.poster) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={base} src={project.poster} alt="" />;
  }

  const [c1, c2, c3] = project.palette;
  return (
    <div
      aria-hidden="true"
      className={twMerge("project-cover", base)}
      style={{ "--c1": c1, "--c2": c2, "--c3": c3 } as CSSProperties}
    />
  );
}
