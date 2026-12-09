import type { Metadata } from "next";
import { Header } from "@/sections/Header";
import { LogoTicker } from "@/sections/LogoTicker";
import { ProjectProcess } from "@/sections/ProjectProcess";
import { Pricing } from "@/sections/Pricing";
import FAQs from "@/components/ui/faqs-component";
import { CallToAction } from "@/sections/CallToAction";
import Contact from "@/components/ui/contact-01";
import { Footer } from "@/sections/Footer";

export const metadata: Metadata = {
  title: "Services & Pricing | Sekwaticode",
};

export default function ServicesPage() {
  return (
    <>
      <Header />
      <LogoTicker />
      <ProjectProcess />
      <Pricing />
      <FAQs />
      <CallToAction />
      <Contact />
      <Footer />
    </>
  );
}
