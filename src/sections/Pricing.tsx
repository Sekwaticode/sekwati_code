import { Briefcase, CalendarCheck, ShoppingCart } from "lucide-react";

import PricingTable from "@/components/ui/pricing";
import type { PricingColumnProps } from "@/components/ui/pricing-utils/pricing-column";

const enquire = {
  label: "Enquire Now",
  href: "/contact",
  scrollTo: "#Contact", // scrolls to the contact form when it's on the page
};

const pricingPlans: PricingColumnProps[] = [
  {
    name: "Enterprise Website",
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
    name: "E-Commerce Site",
    icon: <ShoppingCart className="size-4" />,
    description:
      "Sell online with a full store, secure admin area and content you can manage yourself.",
    price: 10000,
    priceNote: "Once-off project fee. Paid per approved milestone through escrow.",
    cta: { ...enquire, variant: "glow" },
    featuresTitle: "Everything in Enterprise Website, plus:",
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
    name: "Booking Website",
    icon: <CalendarCheck className="size-4" />,
    description:
      "Let clients book appointments online, with automatic notifications for you and them.",
    price: 20000,
    promotionText: "Premium",
    priceNote: "Once-off project fee. Paid per approved milestone through escrow.",
    cta: { ...enquire, variant: "default" },
    featuresTitle: "Everything in Enterprise Website, plus:",
    features: [
      "Appointment booking calendar",
      "Email notifications for clients and providers",
      "Filter and search features",
      "Admin panel with secured login",
      "Content management system",
      "Optional mobile app (+R10,000)",
    ],
    variant: "glow-brand",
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
      footnote="Need something custom? Every project starts with a free discovery call, and we'll quote your exact scope."
    />
  );
};
