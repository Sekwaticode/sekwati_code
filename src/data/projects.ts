/**
 * Projects shown in the landing-page "Selected work" grid and on each
 * /projects/[slug] case-study page.
 *
 * PLACEHOLDER CONTENT: these entries are stand-ins modelled on the kinds of
 * businesses in the testimonials. Replace them with real projects before
 * going live.
 *
 * Media: drop a short, silent, looping clip (ideally < 3 MB, 1280px wide,
 * H.264 .mp4) in /public/projects/ and set `video: "/projects/<file>.mp4"`.
 * Add a `poster` still for the first frame. With neither set, the card shows
 * an animated gradient built from `palette`.
 *
 * The first project in the list gets the large 2×2 tile on the landing page.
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
  logo?: { src: string; background: string };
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
    slug: "crumb-collective",
    name: "Crumb Collective",
    category: "Online ordering",
    tagline: "Custom cake orders and delivery slots, online",
    client: "Crumb Collective Bakery",
    year: "2025",
    services: ["E-commerce store", "Custom order forms", "Delivery scheduling"],
    stack: ["Next.js", "Supabase", "Yoco"],
    intro:
      "A small bakery was taking every order over WhatsApp. They needed a site where customers could order, customise and pay without a back-and-forth.",
    challenge:
      "Custom cakes come with dozens of options, and every order has to fit the kitchen's capacity and the delivery routes for the day.",
    solution:
      "A guided cake builder collects every detail up front, and a delivery calendar only offers slots the bakery can actually fill. Payments are taken at checkout.",
    outcomes: [
      "Orders arrive complete, with nothing to chase",
      "Delivery days that never overbook",
      "Payment taken before baking starts",
    ],
    palette: ["#E1CD86", "#F2A65A", "#7A3E1D"],
    headline: ["Crumb", "Collective"],
  },
  {
    slug: "serenity-spa",
    name: "Serenity Spa",
    category: "Booking platform",
    tagline: "Bookings with deposits, so the diary stays full",
    client: "Serenity Day Spa",
    year: "2024",
    services: ["Booking platform", "Deposits", "Staff scheduling"],
    stack: ["Next.js", "Supabase", "Paystack"],
    intro:
      "A beauty spa was losing hours every week to no-shows and phone tag. They wanted clients to book and secure appointments on their own.",
    challenge:
      "Treatments vary in length and need specific therapists and rooms, and the spa wanted a deposit on every booking without making checkout feel heavy.",
    solution:
      "Clients pick a treatment, see only real availability, and pay a small deposit to confirm. Staff see their day in one schedule.",
    outcomes: [
      "Clients book and pay without calling",
      "Deposits that discourage no-shows",
      "One shared schedule for the whole team",
    ],
    palette: ["#BBCB92", "#71C2EF", "#1F4D46"],
    headline: ["Serenity Spa", "fully booked"],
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
