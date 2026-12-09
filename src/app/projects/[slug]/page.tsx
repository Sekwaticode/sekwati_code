import "@/components/projects/projects.css";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/sections/Header";
import { CallToAction } from "@/sections/CallToAction";
import { Footer } from "@/sections/Footer";
import { getNextProject, getProject, projects, transitionName } from "@/data/projects";
import CoverBleedHero from "@/components/ui/cover-bleed-hero";
import walletImage from "@/assets/hero-frame-99.webp";
import { coverPhotos } from "@/components/projects/cover-photos";
import { ProjectCard } from "@/components/projects/project-card";
import { LogoPanel } from "@/components/projects/project-media";
import { ProjectPageScripts, RenderBlockUntil, RenderMarker } from "@/components/projects/page-scripts";
import { BackToProjects } from "@/components/projects/back-to-projects";

type Props = { params: { slug: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const project = getProject(params.slug);
  if (!project) return {};
  return {
    title: `${project.name} | Case study | Sekwaticode`,
    description: project.intro,
  };
}

export default function CaseStudyPage({ params }: Props) {
  const project = getProject(params.slug);
  if (!project) notFound();
  const next = getNextProject(project.slug);

  const details = (
    [
      ["Client", project.client],
      ["Year", project.year],
      ["Services", project.services.join(", ")],
      ["Built with", project.stack.join(", ")],
    ] as [string, string][]
  ).filter(([, value]) => value);

  return (
    <>
      <RenderBlockUntil id="case-hero-parsed" />
      <ProjectPageScripts />
      <Header />

      <main className="pb-24">
        {/* Cover. The project's card morphs into its photo panel: the panel
            takes the shared view-transition-name from --vt-name (projects.css). */}
        <div
          id="case-hero"
          className="case-cover relative mx-3 mt-3 overflow-hidden rounded-2xl md:mx-5"
          style={{ "--vt-name": transitionName(project.slug) } as CSSProperties}
          data-logo={project.logo ? "" : undefined}
        >
          {/* Fills the letterbox around the logo panel while the card grows into the cover (projects.css) */}
          {project.logo && <style>{`:root{--vt-logo-bg:${project.logo.background}}`}</style>}
          <CoverBleedHero
            showNav={false}
            line1={project.headline[0]}
            line2={project.headline[1]}
            body={project.tagline}
            ctaLabel="Read the story"
            ctaHref="#story"
            // With a logo, the cover shows the same panel as the grid card, so the card looks
            // like it simply grows; the wallet cut-out would sit on top of the logo, so it goes.
            product={project.logo ? "" : walletImage.src}
            productAlt="A black wallet holding payment cards"
            productRatio={1}
            photos={coverPhotos(project)}
            panel={project.logo ? <LogoPanel logo={project.logo} /> : undefined}
            height="max(560px, calc(100svh - 150px))"
          />

          <div className="absolute left-4 top-4 z-10 flex items-center gap-3 md:left-6">
            <BackToProjects className="grid size-10 place-items-center rounded-full bg-[#121212]/[0.07] text-[#121212] transition hover:bg-[#121212]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121212]" />
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#121212]/60">
              {project.category} · {project.year}
            </p>
          </div>
        </div>
        <RenderMarker id="case-hero-parsed" />

        <div className="container">
          <div id="story" className="mx-auto max-w-5xl scroll-mt-28">
            <p className="mt-14 text-2xl leading-snug tracking-tight text-[#010D3E] md:mt-20 md:text-4xl md:leading-tight">
              {project.intro}
            </p>

            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-y border-black/10 py-8 md:grid-cols-4">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-medium uppercase tracking-[0.14em] text-black/50">{label}</dt>
                  <dd className="mt-2 text-[15px] leading-snug text-[#010D3E]">{value}</dd>
                </div>
              ))}
            </dl>

            {project.banner && (
              <figure className="mt-12 overflow-hidden rounded-2xl border border-black/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={project.banner.src}
                  alt={project.banner.alt}
                  width={1920}
                  height={1080}
                  loading="lazy"
                  className="block h-auto w-full"
                />
              </figure>
            )}

            <div className="mt-16 grid gap-12 md:grid-cols-2 md:gap-16">
              <section>
                <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#4D7C0F]">The challenge</h2>
                <p className="mt-4 text-lg leading-relaxed text-[#010D3E]/80">{project.challenge}</p>
              </section>
              <section>
                <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#4D7C0F]">What we built</h2>
                <p className="mt-4 text-lg leading-relaxed text-[#010D3E]/80">{project.solution}</p>
              </section>
            </div>

            <section className="mt-16">
              <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#4D7C0F]">The outcome</h2>
              <ul className="mt-6 grid gap-3 md:grid-cols-3">
                {project.outcomes.map((outcome) => (
                  <li
                    key={outcome}
                    className="rounded-2xl border border-black/10 bg-white/70 p-5 text-[17px] leading-snug tracking-tight text-[#010D3E] backdrop-blur"
                  >
                    {outcome}
                  </li>
                ))}
              </ul>
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary mt-8 inline-flex"
                >
                  Visit the live site
                </a>
              )}
            </section>

            {next.slug !== project.slug && (
              <ProjectCard
                project={next}
                featured
                eyebrow="Next project"
                lateName
                className="mt-20 h-[50svh] min-h-[320px]"
              />
            )}
          </div>
        </div>
      </main>

      <CallToAction />
      <Footer />
    </>
  );
}
