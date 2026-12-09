import "@/components/projects/projects.css";
import { projects } from "@/data/projects";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectPageScripts, RenderBlockUntil, RenderMarker } from "@/components/projects/page-scripts";

/**
 * "Selected work" bento grid. Each card opens its case study with a view
 * transition (see projects.css). The `projects-home` class tells the
 * transition CSS which page is the grid.
 */
export const Projects = () => {
  const [featured, ...rest] = projects.slice(0, 6);

  return (
    <section id="projects" className="scroll-mt-24 py-24">
      <RenderBlockUntil id="projects-grid-parsed" />
      <ProjectPageScripts />
      <div className="container">
        <div className="section-heading">
          <h2 className="section-title">Selected Work</h2>
          <p className="section-description mt-5">
            Brands and websites we have designed and built for South African
            businesses. Open any project for the full story.
          </p>
        </div>

        {/* The featured tile spans two rows; with only two others they fill the column
            beside it, so the grid is two rows tall instead of leaving the third empty. */}
        <div
          id="projects-grid"
          className={`projects-home mt-12 grid grid-cols-1 gap-3 md:h-[min(calc(100svh-140px),820px)] md:min-h-[600px] md:grid-cols-3 ${
            rest.length <= 2 ? "md:grid-rows-2" : "md:grid-rows-3"
          }`}
        >
          <ProjectCard
            project={featured}
            featured
            className="aspect-[4/5] md:col-span-2 md:row-span-2 md:aspect-auto"
          />
          {rest.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              className="aspect-[16/10] md:aspect-auto"
            />
          ))}
        </div>
        <RenderMarker id="projects-grid-parsed" />
      </div>
    </section>
  );
};
