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
  video?: string;
  poster?: string;
  liveUrl?: string;
};

export const projects: Project[] = [
  {
    slug: "bloom-and-thread",
    name: "Bloom & Thread",
    category: "E-commerce",
    tagline: "An online boutique that feels like the shop floor",
    client: "Bloom & Thread Boutique",
    year: "2025",
    services: ["E-commerce store", "Brand-led design", "Inventory backend"],
    stack: ["Next.js", "Supabase", "PayFast"],
    intro:
      "A fashion boutique with a loyal walk-in following wanted an online store that carried the same personality as the physical shop, without giving up an easy way to manage stock.",
    challenge:
      "Off-the-shelf themes made the brand look like every other store. The owners also needed to add new pieces, sizes and colourways themselves, often several times a week.",
    solution:
      "We designed an editorial storefront around large product imagery and short, styled collections, and built a simple inventory backend so the team can publish new arrivals in minutes.",
    outcomes: [
      "A storefront that matches the boutique's look and tone",
      "Stock, sizes and collections managed in-house",
      "A checkout built for mobile shoppers",
    ],
    palette: ["#C6FF00", "#E1CD86", "#2E4A0A"],
    headline: ["Bloom & Thread", "online, in style"],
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
  {
    slug: "ridgeline-roofing",
    name: "Ridgeline Roofing",
    category: "Business website",
    tagline: "A trades website that turns visits into quotes",
    client: "Ridgeline Roofing",
    year: "2024",
    services: ["Business website", "Quote requests", "Local SEO"],
    stack: ["Next.js", "Vercel"],
    intro:
      "A roofing company relied entirely on word of mouth. They needed a professional online home that fit their budget and made it easy to ask for a quote.",
    challenge:
      "Most of their customers search on a phone, often during an emergency, and need to reach someone fast.",
    solution:
      "A fast, mobile-first site with clear services, a gallery of completed jobs and a short quote form that lands straight in the owner's inbox.",
    outcomes: [
      "A credible first impression for new customers",
      "Quote requests in two taps on mobile",
      "Completed jobs on show as proof of work",
    ],
    palette: ["#71C2EF", "#3BFFFF", "#0B2A4A"],
    headline: ["Ridgeline", "Roofing"],
  },
  {
    slug: "verdant-skin",
    name: "Verdant Skin",
    category: "E-commerce",
    tagline: "A calm, quick checkout for organic skincare",
    client: "Verdant Skincare",
    year: "2024",
    services: ["E-commerce store", "Mobile optimisation", "Checkout"],
    stack: ["Next.js", "Supabase", "PayFast"],
    intro:
      "An organic skincare brand had outgrown its marketplace listing and wanted a store of its own with a checkout as clean as its products.",
    challenge:
      "Most of their customers arrive from social media on a phone, so every extra step at checkout cost them sales.",
    solution:
      "A light, ingredient-led storefront with a one-page checkout tuned for mobile, plus product pages that answer the usual questions before they're asked.",
    outcomes: [
      "A brand-owned store, off the marketplace",
      "A one-page mobile checkout",
      "Product pages that answer questions up front",
    ],
    palette: ["#BBCB92", "#E1CD86", "#2E4A2A"],
    headline: ["Verdant Skin", "calm checkout"],
  },
  {
    slug: "northbound-logistics",
    name: "Northbound Logistics",
    category: "Corporate website",
    tagline: "A multipage site for a growing logistics firm",
    client: "Northbound Logistics",
    year: "2023",
    services: ["Multipage website", "Brand refresh", "Content structure"],
    stack: ["Next.js", "Vercel"],
    intro:
      "A logistics company needed a site that could present its services, team and track record to corporate clients and tender panels.",
    challenge:
      "Years of services, certifications and case histories had to be organised into something a busy procurement team could scan quickly.",
    solution:
      "We restructured their content into clear service pages, a team section and a portfolio of past contracts, wrapped in a modern, confident design.",
    outcomes: [
      "Services and credentials easy to find",
      "A portfolio ready to share with tender panels",
      "Built and launched on the agreed deadline",
    ],
    palette: ["#3BFFFF", "#71C2EF", "#151A3A"],
    headline: ["Northbound", "Logistics"],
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
