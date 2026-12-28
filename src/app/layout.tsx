import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ChatWidget } from "@/components/chat-widget";
import { twMerge } from "tailwind-merge";

// DM Sans (variable, Latin) stored in the repo rather than fetched from Google
// Fonts at build time, so builds and dev compiles don't depend on that download.
const dmSans = localFont({
  src: "../assets/fonts/dm-sans-latin-var.woff2",
  weight: "100 1000",
  display: "swap",
});

export const metadata: Metadata = {
  // Makes the link preview image an absolute URL, which X, WhatsApp, etc. require
  metadataBase: new URL("https://sekwaticode.com"),
  title: "Sekwaticode | Web Development for Businesses",
  description:
    "Web Solution Service for landing pages, websites, e-commerce sites and application development",
  // Link previews. The image is opengraph-image.png in this folder; each page's own
  // title and description are used, so don't set them here.
  openGraph: {
    type: "website",
    siteName: "Sekwaticode",
    locale: "en_ZA",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="relative">
      <body className={twMerge(dmSans.className, "antialiased bg-white")}>
        {/* Site-wide grid background, fixed behind every page */}
        <div className="fixed inset-0 -z-10">
          <div className="relative h-full w-full bg-white">
            <div className="absolute bottom-0 left-0 right-0 top-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]"></div>
          </div>
        </div>
        {children}
      </body>
      <ChatWidget />
    </html>
  );
}
