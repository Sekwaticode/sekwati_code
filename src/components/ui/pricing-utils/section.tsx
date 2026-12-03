import * as React from "react";

import { cn } from "@/lib/utils";

export function Section({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "bg-background text-foreground px-4 py-12 md:py-24 overflow-hidden",
        className
      )}
      {...props}
    />
  );
}
