import type { Project } from "@/data/projects";

/**
 * Photos for a case study's cover: the project's own, else its poster, else
 * three gradient "frames" in its palette (inline SVG, so nothing to host).
 * The gradients match the project's card, so the card -> cover morph reads
 * as one picture.
 */
export function coverPhotos(project: Project): { src: string; alt: string }[] {
  if (project.photos?.length) return project.photos;
  if (project.poster) return [{ src: project.poster, alt: `${project.name}, project preview` }];

  const [c1, c2, c3] = project.palette;
  // Three arrangements of the same palette: [x%, y%, radius%] for each colour.
  const frames: [number, number, number][][] = [
    [[18, 22, 60], [85, 28, 55], [55, 105, 80]],
    [[80, 15, 55], [15, 70, 60], [60, 110, 75]],
    [[50, 0, 70], [10, 100, 60], [95, 85, 55]],
  ];
  return frames.map((spots, i) => ({
    src: gradientSvg([c1, c2, c3], spots),
    alt: `${project.name}, abstract cover ${i + 1} of ${frames.length}`,
  }));
}

function gradientSvg(colours: string[], spots: [number, number, number][]) {
  const defs = spots
    .map(([x, y, r], i) =>
      `<radialGradient id="g${i}" cx="${x}%" cy="${y}%" r="${r}%"><stop offset="0" stop-color="${colours[i]}"/><stop offset="1" stop-color="${colours[i]}" stop-opacity="0"/></radialGradient>`,
    )
    .join("");
  const layers = spots.map((_, i) => `<rect width="1600" height="1067" fill="url(#g${i})"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1067" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><rect width="1600" height="1067" fill="#0b0b12"/>${layers}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
