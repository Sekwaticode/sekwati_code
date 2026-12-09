import type { CSSProperties } from "react";
import SocialX from "@/assets/social-x.svg";
import SocialInsta from "@/assets/social-insta.svg";
import SocialLinkedIn from "@/assets/social-linkedin.svg";
import SocialPin from "@/assets/social-pin.svg";
import SocialYoutube from "@/assets/social-youtube.svg";
import { WordmarkFooter, type FooterColumn } from "@/components/ui/wordmark-footer";
import { siteNav } from "@/data/site-nav";

// The same groups as the header menu (see src/data/site-nav.ts).
const columns: FooterColumn[] = siteNav.map(({ label, links }) => ({ title: label, links }));

export const Footer = () => {
  return (
    <WordmarkFooter
      id="Footer"
      name="SekwatiCode"
      legalName="SekwatiCode, Inc. All rights reserved."
      year={new Date().getFullYear()}
      description="Websites, online stores, custom CRMs, web apps and mobile apps, designed and built to grow your business."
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
