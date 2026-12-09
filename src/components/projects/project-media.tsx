import type { CSSProperties } from "react";
import { twMerge } from "tailwind-merge";
import type { Project } from "@/data/projects";

/**
 * A client's logo centred on its brand colour. The grid card and the case
 * study's cover both use this, so the card-to-cover transition reads as the
 * same panel growing: keep the logo's width a share of the panel (not a fixed
 * size), which is what lets the two line up as it scales (see projects.css).
 */
export function LogoPanel({
  logo,
  className,
}: {
  logo: NonNullable<Project["logo"]>;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={twMerge("absolute inset-0 grid place-items-center", className)}
      style={{ background: logo.background }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        alt=""
        className="h-auto max-h-[70%] object-contain"
        style={{ width: `${(logo.width ?? 0.62) * 100}%` }}
      />
    </div>
  );
}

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

  if (project.logo) {
    return <LogoPanel logo={project.logo} className={base} />;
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
