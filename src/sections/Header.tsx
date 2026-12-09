"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import CardNav from "@/components/ui/card-nav";
import { siteNav } from "@/data/site-nav";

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
          items={siteNav}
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
