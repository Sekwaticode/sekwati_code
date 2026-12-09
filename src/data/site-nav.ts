/**
 * The site's main links, shared by the header menu and the footer so the two
 * always match. Change a link here and both update.
 */
export interface SiteNavGroup {
  label: string;
  /** Shown under the group's name in the header menu. */
  description: string;
  links: { label: string; href: string }[];
}

export const siteNav: SiteNavGroup[] = [
  {
    label: "Company",
    description: "Who we are, the work we've done and what our clients say.",
    links: [
      { label: "Home", href: "/" },
      { label: "About", href: "/about" },
      { label: "Projects", href: "/projects" },
      { label: "Testimonials", href: "/testimonials" },
    ],
  },
  {
    label: "Services",
    description: "Websites, online stores, custom CRMs, web apps and mobile apps.",
    links: [
      { label: "Services & Pricing", href: "/services" },
      { label: "How it works", href: "/services#How-It-Works" },
      { label: "Pricing plans", href: "/services#Pricing" },
      { label: "FAQs", href: "/services#FAQs" },
    ],
  },
  {
    label: "Get in touch",
    description: "Start a new project, or manage an existing one in your portal.",
    links: [
      { label: "Contact us", href: "/contact" },
      { label: "Client portal", href: "/portal/login" },
    ],
  },
];
