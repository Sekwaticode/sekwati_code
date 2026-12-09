import { cn } from "@/lib/utils";

import {
  PricingColumn,
  type PricingColumnProps,
} from "@/components/ui/pricing-utils/pricing-column";
import { Section } from "@/components/ui/pricing-utils/section";

export interface PricingProps {
  id?: string;
  title?: string | false;
  description?: string | false;
  plans?: PricingColumnProps[] | false;
  /** Small print under the plans. */
  footnote?: React.ReactNode;
  className?: string;
}

export default function Pricing({
  id,
  title = "Simple, transparent pricing",
  description = false,
  plans = [],
  footnote,
  className = "",
}: PricingProps) {
  return (
    <Section id={id} className={cn(className)}>
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-12">
        {(title || description) && (
          <div className="flex flex-col items-center gap-4 px-4 text-center md:gap-6">
            {title && (
              <h2 className="text-3xl font-semibold leading-tight tracking-tight md:text-5xl md:leading-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-muted-foreground max-w-[600px] text-base font-medium md:text-xl">
                {description}
              </p>
            )}
          </div>
        )}
        {plans !== false && plans.length > 0 && (
          // Flex rather than grid so a short last row (e.g. 2 of 5) sits centred
          <div className="mx-auto flex w-full flex-wrap justify-center gap-8">
            {plans.map((plan) => (
              <PricingColumn
                key={plan.name}
                {...plan}
                className={cn(
                  "w-full md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]",
                  plan.className
                )}
              />
            ))}
          </div>
        )}
        {footnote && (
          <p className="text-muted-foreground max-w-[600px] px-4 text-center text-sm">
            {footnote}
          </p>
        )}
      </div>
    </Section>
  );
}
