"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import CardNav, { type CardNavItem } from "@/components/ui/card-nav";

const navItems: CardNavItem[] = [
  {
    label: "Company",
    description: "Who we are, and what our clients say about working with us.",
    links: [
      { label: "Home", href: "/" },
      { label: "About", href: "/about" },
      { label: "Projects", href: "/#projects" },
      { label: "Testimonials", href: "/testimonials" },
    ],
  },
  {
    label: "Services",
    description: "Business websites, e-commerce stores and booking platforms.",
    links: [
      { label: "Services & Pricing", href: "/services" },
      { label: "How it works", href: "/services#How-It-Works" },
      { label: "Pricing plans", href: "/services#Pricing" },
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

export const Header = () => {
  return (
    <>
      {/* Top Bar */}
      <div className="flex justify-center items-center py-3 bg-black text-white text-sm gap-3">
        <p className="text-white/60 hidden md:block">
          Premium Web Solutions Tailored to Your Business Needs
        </p>
        <Link
          href="/contact"
          className="bg-[linear-gradient(to_right,#C6FF00,#E1CD86,#9BE15D,#C6FF00)]
                     [background-size:200%] text-transparent bg-clip-text font-medium"
        >
          Contact Now
        </Link>
      </div>

      {/* Floating glass navigation. The wrapper ignores clicks so only the bar itself blocks the page. */}
      <header
        id="Header"
        className="sticky top-0 z-40 px-4 pt-3 pointer-events-none"
      >
        <CardNav
          className="pointer-events-auto"
          // eslint-disable-next-line @next/next/no-img-element
          logo={<img src="/brand/logo-horizontal.svg" alt="" width={110} height={40} />}
          logoAlt="Sekwaticode home"
          logoHref="/"
          items={navItems}
          cta={{ label: "Start a project", href: "/contact" }}
          linkComponent={Link}
          theme="dark"
          surface="glass"
          cardEffect="rise"
          openOn="click"
          maxWidth={900}
          style={{ "--cn-logo": "40px" } as CSSProperties}
        />
      </header>
    </>
  );
};
