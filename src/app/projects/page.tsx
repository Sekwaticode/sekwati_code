import type { Metadata } from "next";
import { Header } from "@/sections/Header";
import { Projects } from "@/sections/Projects";
import { Testimonials } from "@/sections/Testimonials";
import { CallToAction } from "@/sections/CallToAction";
import Contact from "@/components/ui/contact-01";
import { Footer } from "@/sections/Footer";

export const metadata: Metadata = {
  title: "Projects | Sekwaticode",
};

export default function ProjectsPage() {
  return (
    <>
      <Header />
      <Projects />
      <Testimonials />
      <CallToAction />
      <Contact />
      <Footer />
    </>
  );
}
