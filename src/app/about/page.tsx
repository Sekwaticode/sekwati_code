import type { Metadata } from "next";
import { Header } from "@/sections/Header";
import { ProductShowcase } from "@/sections/ProductShowcase";
import { LogoTicker } from "@/sections/LogoTicker";
import { Testimonials } from "@/sections/Testimonials";
import FAQs from "@/components/ui/faqs-component";
import { CallToAction } from "@/sections/CallToAction";
import Contact from "@/components/ui/contact-01";
import { Footer } from "@/sections/Footer";

export const metadata: Metadata = {
  title: "About | Sekwaticode",
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <ProductShowcase />
      <LogoTicker />
      <Testimonials />
      <FAQs />
      <CallToAction />
      <Contact />
      <Footer />
    </>
  );
}
