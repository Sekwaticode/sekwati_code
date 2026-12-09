/**
 * Client projects shown in the /projects "Selected work" grid and on each
 * /projects/[slug] case-study page.
 *
 * Media, in order of preference: a `video` (short, silent, looping clip,
 * ideally < 3 MB, 1280px wide, H.264 .mp4 in /public/projects/, with a
 * `poster` still), a `logo` on the brand colour (the card and the cover show
 * the same logo panel, so the card appears to grow into the page), a
 * `poster`, or else an animated gradient built from `palette`.
 *
 * The first project in the list gets the large 2×2 tile.
 */

export type Project = {
  slug: string;
  name: string;
  category: string;
  /** One line under the name on the landing-page card. */
  tagline: string;
  client: string;
  year: string;
  services: string[];
  stack: string[];
  /** The opening paragraph under the case-study hero. */
  intro: string;
  challenge: string;
  solution: string;
  outcomes: string[];
  /** Three colours for the gradient cover used when there is no video. */
  palette: [string, string, string];
  /**
   * The case study cover's two lines of giant type. Keep each line to about
   * 16 characters, or it runs off the edge on narrower screens.
   */
  headline: [string, string];
  /**
   * Wide photos (about 3:2) for the case study cover; clicking the wallet
   * steps through them. Without any, the cover uses gradients from `palette`.
   */
  photos?: { src: string; alt: string }[];
  /**
   * The client's logo for the grid card, centred on its brand colour. Used
   * when there is no video; takes the place of the poster or gradient.
   */
  logo?: {
    src: string;
    background: string;
    /**
     * The logo's width as a share of its panel, the same on the card and the
     * cover (default 0.62, for wide horizontal logos). Use less for taller
     * logos so they still fit the cover's wide photo strip.
     */
    width?: number;
  };
  /** A full-width brand image (16:9) shown under the project details. */
  banner?: { src: string; alt: string };
  video?: string;
  poster?: string;
  liveUrl?: string;
};

export const projects: Project[] = [
  {
    slug: "jabula-crane-hire",
    name: "Jabula Crane Hire",
    category: "Brand & Website",
    tagline: "Lifting your project to the next level",
    client: "Jabula Crane Hire",
    year: "2026",
    services: [
      "Brand identity",
      "Business website",
      "Social media banners",
      "Email signatures",
      "Document templates",
    ],
    // Fill in what the site is built with; the "Built with" line stays hidden while this is empty
    stack: [],
    intro:
      "Jabula Crane Hire hires out mobile cranes, telehandlers and forklifts across Mpumalanga. They needed a brand and a website that look as dependable as the machines they send to site.",
    challenge:
      "A trade business is judged on first impressions: the quote, the invoice, the email and the website all have to look like they come from the same professional outfit.",
    solution:
      "We designed the JCH logo in three lockups, a charcoal-and-orange palette and the tagline “Lifting your project to the next level.” We then carried it across the website, social media covers, email signatures, and letterhead, quotation, invoice and delivery-note templates.",
    outcomes: [
      "One recognisable brand, from site signage to invoices",
      "A website showing the cranes, telehandlers and forklifts for hire",
      "Ready-made templates for quotes, invoices and deliveries",
    ],
    palette: ["#F7802F", "#2B2B2B", "#17191C"],
    headline: ["Jabula Crane", "Hire, lifted"],
    logo: { src: "/projects/jabula-crane-hire/logo.svg", background: "#17191C" },
    banner: {
      src: "/projects/jabula-crane-hire/banner.webp",
      alt: "Jabula Crane Hire banner: “Lifting your project to the next level” beside the JCH logo",
    },
    liveUrl: "https://jabulacranehire.netlify.app/",
  },
  {
    slug: "surface-company",
    name: "Surface Company",
    category: "Brand & Website",
    tagline: "A floor-tile brand and a website for specialist flooring",
    client: "Surface Company",
    year: "2026",
    services: [
      "Logo and emblem",
      "Brand guidelines",
      "Business website",
      "Stationery and vehicle graphics",
    ],
    stack: ["Next.js"],
    intro:
      "Surface Company lays and restores specialist floors across South Africa: epoxy and resin, PU, polished concrete, terrazzo, decorative finishes, sealing and refurbishment. They needed an identity and a website that look as professional as the floors they put down.",
    challenge:
      "Flooring contractors tend to look alike. The brand had to be recognisable from the street and simple enough to embroider and stamp, and the website had to explain eight different flooring systems without overwhelming a client who just wants a better floor.",
    solution:
      "We designed an emblem that is itself a floor tile: a square cut along 45° lines into slabs, separated by white grout and held in a bold frame, with colour blocking taken from Ndebele mural painting. Around it we built a full kit, from logo versions and a six-colour palette to the business card, site sign and branded van. The website carries the brand online: every flooring system, before-and-after resurfacing, the industries served, a four-step process from assessment to final finish, and quote requests by form or WhatsApp.",
    outcomes: [
      "A logo that reads as flooring at a glance",
      "Every flooring system explained on one site",
      "Quote requests straight from the site or WhatsApp",
    ],
    palette: ["#D7262E", "#1F4FB0", "#111111"],
    headline: ["Surface Company", "laid like tile"],
    logo: { src: "/projects/surface-company/logo.svg", background: "#111111" },
    liveUrl: "https://surfacecompany.co.za/",
  },
  {
    slug: "the-virtual-boardroom-sa",
    name: "The Virtual Boardroom SA",
    category: "Website",
    tagline: "Where strategy meets success",
    client: "The Virtual Boardroom SA",
    year: "2026",
    services: ["Landing page", "Quote request form", "Brand system"],
    // Fill in what the site is built with; the "Built with" line stays hidden while this is empty
    stack: [],
    intro:
      "The Virtual Boardroom SA offers virtual business support across South Africa: virtual assistance, finance, recruitment, branding and IT, travel, social media, mentorship, events and consulting.",
    challenge:
      "With so many services under one roof, the site had to stay clear and formal, and turn visitors into conversations rather than leave them browsing.",
    solution:
      "We built a landing page in the brand's boardroom black and white, with Archivo type, black service cards and short calls to action: Let's Talk, View Our Services, Get A Free Quote. A quote form collects the details needed to follow up. The design system ties the site to the business card and letterhead.",
    outcomes: [
      "Every service set out on one clear page",
      "A free-quote form that brings in enquiries",
      "Web, card and letterhead that look like one brand",
    ],
    palette: ["#292524", "#78716C", "#000000"],
    headline: ["The Virtual", "Boardroom SA"],
    // The monogram logo is tall, so it takes a smaller share of the panel to fit the cover's strip
    logo: { src: "/projects/the-virtual-boardroom-sa/logo.png", background: "#000000", width: 0.3 },
    liveUrl: "https://virtualboardroomsa.netlify.app/",
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

/** The project after this one, wrapping round to the first. */
export function getNextProject(slug: string) {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

/** Each project's view-transition-name: shared by its card and its hero. */
export function transitionName(slug: string) {
  return `project-${slug}`;
}
