import * as React from "react"
import { Plus } from "lucide-react"

import { cn } from "@/lib/utils"

// Adapted for Tailwind v3: `pointer-coarse:` is a v4 variant, so the media
// query is written out, and the wordmark colour comes from a CSS variable
// (--wordmark-color) instead of v4's --color-primary token.

// at least 44 px tall wherever a finger taps it
const tap =
  "max-md:inline-flex max-md:min-h-11 max-md:items-center [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center"

export type FooterColumn = { title: string; links: { label: string; href: string }[] }

export interface WordmarkFooterProps extends React.HTMLAttributes<HTMLElement> {
  /** The product name: the wordmark top left and the large name at the bottom. */
  name: string
  /** Shown top left in place of the name, such as a logo. */
  brand?: React.ReactNode
  /** The name in the © line. */
  legalName?: string
  year: number
  description?: string
  email?: string
  /** A short status line next to a green dot, such as "All systems normal". */
  status?: string
  /** Extra content under the description, such as social links. */
  extra?: React.ReactNode
  /** What screen readers call the footer navigation. */
  navLabel?: string
  columns: FooterColumn[]
  /** A small link at the end of the bottom line. */
  credit?: { label: string; href: string }
  /** Classes for the large name, e.g. its font size. */
  wordmarkClassName?: string
}

/**
 * A footer with a short description, link columns that fold on phones, and the product name set large,
 * fading into the background.
 */
export function WordmarkFooter({
  name,
  brand,
  legalName,
  year,
  description,
  email,
  status,
  extra,
  navLabel = "Footer",
  columns,
  credit,
  className,
  wordmarkClassName,
  ...props
}: WordmarkFooterProps) {
  return (
    <footer className={cn("relative overflow-hidden bg-background text-foreground", className)} {...props}>
      <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-6 pb-10 pt-16 max-md:gap-6 max-md:pb-6 max-md:pt-12 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          {brand ?? <span className="block text-[25px] font-bold leading-none tracking-tighter">{name}</span>}
          {description && <p className="mt-4 max-w-[300px] text-[14px] leading-[22px] text-muted-foreground">{description}</p>}
          {status && (
            <p className="mt-6 inline-flex items-center gap-2 text-[13px] text-muted-foreground">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
              {status}
            </p>
          )}
          {extra}
        </div>
        <nav aria-label={navLabel} className="grid grid-cols-2 gap-8 max-md:hidden md:col-span-6 md:col-start-7 lg:grid-cols-3">
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">{col.title}</p>
              <ul className="mt-4 grid gap-2.5 [@media(pointer:coarse)]:mt-2 [@media(pointer:coarse)]:gap-0">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className={cn("text-[14px] text-muted-foreground transition-colors hover:text-foreground", tap)}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {/* phones: each column folds away; tap a heading to open it */}
        <nav aria-label={navLabel} className="-mx-4 grid gap-1 md:hidden">
          {columns.map((col) => (
            <details key={col.title} className="group rounded-2xl open:bg-foreground/[0.03]">
              <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
                <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{col.title}</span>
                <Plus
                  className="size-4 text-muted-foreground/80 transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </summary>
              <ul className="px-4 pb-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="block py-3 text-[15px] text-muted-foreground">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
      </div>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 px-6 pb-6 text-[13px] text-muted-foreground/80 sm:flex-row sm:items-center sm:gap-6 md:px-10">
        <p className="tabular-nums">
          © {year} {legalName ?? name}
        </p>
        {email && (
          <a href={`mailto:${email}`} className={cn("hover:text-foreground", tap)}>
            {email}
          </a>
        )}
        {credit && (
          <a href={credit.href} className={cn("hover:text-foreground sm:ml-auto", tap)}>
            {credit.label}
          </a>
        )}
      </div>
      {/* the name, set large and fading into the background */}
      <p
        aria-hidden="true"
        className={cn(
          "pointer-events-none -mb-[0.2em] select-none whitespace-nowrap text-center text-[clamp(96px,24vw,360px)] font-bold leading-[0.9] tracking-[-0.04em] text-transparent [-webkit-background-clip:text] [background-clip:text] [background-image:linear-gradient(to_bottom,color-mix(in_oklab,var(--wordmark-color,currentColor)_32%,transparent),transparent_85%)]",
          wordmarkClassName
        )}
      >
        {name}
      </p>
    </footer>
  )
}

export default WordmarkFooter
