import { AppWindow, Briefcase, ShoppingCart, Smartphone, Users } from "lucide-react";

import PricingTable from "@/components/ui/pricing";
import type { PricingColumnProps } from "@/components/ui/pricing-utils/pricing-column";

const enquire = {
  label: "Enquire Now",
  href: "/contact",
  scrollTo: "#Contact",
};

const requestQuote = { ...enquire, label: "Request a Quote" };
const quoteNote =
  "Scoped and quoted after a free discovery call. Paid per approved milestone through escrow.";

const pricingPlans: PricingColumnProps[] = [
  {
    name: "Website",
    icon: <Briefcase className="size-4" />,
    description:
      "A professional multi-page website with the branding your business needs to look credible.",
    price: 5000,
    priceNote: "Once-off project fee. Start with a deposit held safely in escrow.",
    cta: { ...enquire, variant: "glow" },
    features: [
      "Home, About, Products/Services & Testimonials pages",
      "Multi-page design",
      "WhatsApp button",
      "Google Maps frame",
      "Domain with business emails",
      "Basic SEO",
      "Business card",
      "Email signature",
      "Letterhead",
      "Invoice design",
    ],
    variant: "default",
  },
  {
    name: "E-Commerce",
    icon: <ShoppingCart className="size-4" />,
    description:
      "Sell online with a full store, secure admin area and content you can manage yourself.",
    price: 10000,
    priceNote: "Once-off project fee. Paid per approved milestone through escrow.",
    cta: { ...enquire, variant: "glow" },
    featuresTitle: "Everything in Website, plus:",
    features: [
      "Filter and search features",
      "Shopping cart",
      "Payment integration",
      "Order tracking",
      "Admin panel with secured login",
      "Content management system",

    ],
    variant: "glow",
  },
  {
    name: "Custom CRM",
    icon: <Users className="size-4" />,
    description:
      "One system built around how your business runs: clients, sales, projects and billing in one place.",
    price: 25000,
    priceNote: "Once-off project fee. Paid per approved milestone through escrow.",
    cta: { ...enquire, variant: "glow" },
    featuresTitle: "Everything in Website, plus:",
    features: [
      "Contact and client management",
      "Sales pipeline",
      "Quotes, invoices and payment tracking",
      "Project and task tracking",
      "Client portal with secure login",
      "Reports and dashboards",
      "Automated emails and reminders",
      "Staff accounts with secured login",
    ],
    variant: "glow",
  },
  {
    name: "Custom Web App",
    icon: <AppWindow className="size-4" />,
    description:
      "Software built from scratch for your exact workflow, from internal tools to full online platforms.",
    promotionText: "Premium",
    priceNote: quoteNote,
    cta: { ...requestQuote, variant: "default" },
    featuresTitle: "Everything in Website, plus:",
    features: [
      "Free discovery call and scoping",
      "Custom UX/UI design",
      "User accounts with secured login",
      "Database and admin panel",
      "Integrations with the tools you already use",
      "Hosting setup and launch support",
    ],
    variant: "glow-brand",
  },
  {
    name: "Mobile App",
    icon: <Smartphone className="size-4" />,
    description:
      "An app your customers can download, connected to your website or business system.",
    priceNote: quoteNote,
    cta: { ...requestQuote, variant: "glow" },
    featuresTitle: "Everything in Website, plus:",
    features: [
      "Free discovery call and scoping",
      "Apps for iOS and Android",
      "Custom UX/UI design",
      "Push notifications",
      "Connects to your website or CRM",
      "App Store and Google Play publishing",
    ],
    variant: "glow",
  },
];

export const Pricing = () => {
  return (
    <PricingTable
      id="Pricing"
      className="theme-dark"
      title="Transparent Pricing, Exceptional Value"
      description="Flexible packages for businesses of every size. No hidden fees: you fund a deposit into escrow and only pay for milestones you approve."
      plans={pricingPlans}
      footnote="Not sure which fits? Every project starts with a free discovery call, and we'll recommend the right scope for your business."
    />
  );
};
