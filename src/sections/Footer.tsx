import type { CSSProperties } from "react";
import SocialX from "@/assets/social-x.svg";
import SocialInsta from "@/assets/social-insta.svg";
import SocialLinkedIn from "@/assets/social-linkedin.svg";
import SocialPin from "@/assets/social-pin.svg";
import SocialYoutube from "@/assets/social-youtube.svg";
import { WordmarkFooter, type FooterColumn } from "@/components/ui/wordmark-footer";

// The same groups as the header menu.
const columns: FooterColumn[] = [
  {
    title: "Company",
    links: [
      { label: "Home", href: "/" },
      { label: "About", href: "/about" },
      { label: "Projects", href: "/#projects" },
      { label: "Testimonials", href: "/testimonials" },
    ],
  },
  {
    title: "Services",
    links: [
      { label: "Services & Pricing", href: "/services" },
      { label: "How it works", href: "/services#How-It-Works" },
      { label: "Pricing plans", href: "/services#Pricing" },
    ],
  },
  {
    title: "Get in touch",
    links: [
      { label: "Contact us", href: "/contact" },
      { label: "Client portal", href: "/portal/login" },
    ],
  },
];

export const Footer = () => {
  return (
    <WordmarkFooter
      id="Footer"
      name="SekwatiCode"
      legalName="SekwatiCode, Inc. All rights reserved."
      year={new Date().getFullYear()}
      description="Business websites, online stores and booking platforms, designed and built to bring you customers."
      columns={columns}
      className="border-t border-black/10 bg-white text-[#010D3E] [--muted-foreground:229_30%_35%]"
      style={{ "--wordmark-color": "#4D7C0F" } as CSSProperties}
      wordmarkClassName="text-[clamp(56px,14.5vw,240px)] tracking-tighter"
      brand={
        // The logo is made for dark backgrounds, so on white it sits in a black box.
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/brand/logo-horizontal-on-black.svg" alt="SekwatiCode" width={150} height={55} className="rounded-xl" />
      }
      extra={
        <div className="mt-6 flex gap-5 text-[#010D3E]/70" aria-hidden="true">
          <SocialX />
          <SocialInsta />
          <SocialLinkedIn />
          <SocialPin />
          <SocialYoutube />
        </div>
      }
    />
  );
};
