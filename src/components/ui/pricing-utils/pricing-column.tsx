"use client";

import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { CircleCheckBig } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const pricingColumnVariants = cva(
  "relative flex flex-col gap-6 overflow-hidden rounded-2xl border p-8 shadow-[0_20px_25px_-5px_var(--shadow),0_8px_10px_-6px_var(--shadow)]",
  {
    variants: {
      variant: {
        default: "border-border bg-gradient-to-b from-foreground/[0.04] to-transparent",
        glow:
          "border-border bg-gradient-to-b from-foreground/[0.07] to-transparent after:pointer-events-none after:absolute after:-top-32 after:left-1/2 after:h-32 after:w-full after:-translate-x-1/2 after:rounded-[50%] after:bg-foreground/20 after:blur-[72px] after:content-['']",
        "glow-brand":
          "border-brand/30 bg-gradient-to-b from-brand/[0.08] to-transparent after:pointer-events-none after:absolute after:-top-32 after:left-1/2 after:h-32 after:w-full after:-translate-x-1/2 after:rounded-[50%] after:bg-brand/50 after:blur-[72px] after:content-['']",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface PricingColumnProps
  extends VariantProps<typeof pricingColumnVariants> {
  name: string;
  icon?: React.ReactNode;
  description: string;
  /** Leave out for work that is quoted per project: the card then shows "Request a quote". */
  price?: number;
  /** Shown before the price. Defaults to "R" (South African rand). */
  currency?: string;
  /** Optional crossed-out price shown next to the current price. */
  originalPrice?: number;
  /** Optional small badge next to the plan name, e.g. "Premium". */
  promotionText?: string;
  priceNote: string;
  cta: {
    variant: "glow" | "default";
    label: string;
    href: string;
    /** If this element exists on the page, scroll to it instead of navigating. */
    scrollTo?: string;
  };
  /** Optional line above the feature list, e.g. "Everything in X, plus:". */
  featuresTitle?: string;
  features: string[];
  className?: string;
}

export function PricingColumn({
  name,
  icon,
  description,
  price,
  currency = "R",
  originalPrice,
  promotionText,
  priceNote,
  cta,
  featuresTitle,
  features,
  variant,
  className,
}: PricingColumnProps) {
  const formatPrice = (value: number) => value.toLocaleString("en-ZA");

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!cta.scrollTo) return;
    const target = document.querySelector(cta.scrollTo);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className={cn(pricingColumnVariants({ variant }), className)}>
      <hr
        className={cn(
          "absolute top-0 left-[10%] h-px w-4/5 border-0 bg-gradient-to-r from-transparent via-foreground/60 to-transparent",
          variant === "glow-brand" && "via-brand"
        )}
      />
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 font-bold">
            {icon && (
              <span className="text-muted-foreground flex items-center">
                {icon}
              </span>
            )}
            {name}
            {promotionText && (
              <span className="ml-auto rounded-full border border-brand/40 bg-brand/10 px-3 py-0.5 text-xs font-medium text-brand-foreground">
                {promotionText}
              </span>
            )}
          </h3>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>

        <div className="flex min-h-12 flex-wrap items-baseline gap-x-3 gap-y-1">
          {price === undefined ? (
            <span className="text-4xl font-bold tracking-tight">
              Request a quote
            </span>
          ) : (
            <div className="flex items-baseline gap-1">
              <span className="text-muted-foreground text-2xl font-bold">
                {currency}
              </span>
              <span className="text-5xl font-bold tracking-tight">
                {formatPrice(price)}
              </span>
            </div>
          )}
          {price !== undefined && originalPrice !== undefined && originalPrice > price && (
            <span className="text-muted-foreground text-lg line-through">
              {currency}
              {formatPrice(originalPrice)}
            </span>
          )}
        </div>

        <Button variant={cta.variant} size="lg" asChild>
          <Link href={cta.href} onClick={handleClick}>
            {cta.label}
          </Link>
        </Button>
        <p className="text-muted-foreground text-sm">{priceNote}</p>
        <hr className="border-border" />
      </div>

      <div className="flex flex-col gap-3">
        {featuresTitle && (
          <p className="text-sm font-medium">{featuresTitle}</p>
        )}
        <ul className="flex flex-col gap-2">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm">
              <CircleCheckBig className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
