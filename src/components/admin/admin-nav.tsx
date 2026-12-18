"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MAIN = [
  ["/admin", "Dashboard"],
  ["/admin/pipeline", "Pipeline"],
  ["/admin/contacts", "Contacts"],
  ["/admin/projects", "Projects"],
  ["/admin/billing", "Billing"],
  ["/admin/requests", "Requests"],
  ["/admin/outreach", "Outreach"],
  ["/admin/reports", "Reports"],
];

const MORE = [
  ["/admin/overview", "CRM overview"],
  ["/admin/recurring", "Recurring invoices"],
  ["/admin/services", "Domains & renewals"],
  ["/admin/expenses", "Expenses"],
  ["/admin/contracts", "Contracts"],
  ["/admin/templates", "Project templates"],
  ["/admin/automation", "Automation & emails"],
  ["/admin/brand-kit", "Brand kit"],
  ["/admin/settings", "Settings"],
];

/** Admin header. `account` is the email and sign-out area, rendered on the right. */
export function AdminNav({ account }: { account: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // Close both menus after navigating: the layout stays mounted between pages.
  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // Close the desktop "More" dropdown on an outside click or Escape.
  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  // "/admin" (the dashboard) only matches itself, or it would light up on every admin page
  const active = (href: string) =>
    href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const moreActive = MORE.some(([href]) => active(href));

  return (
    <div className="mx-auto max-w-6xl px-4">
      <div className="flex items-center justify-between gap-4 py-3">
        <nav className="flex shrink-0 items-center gap-x-6 text-sm">
          <Link href="/admin" className="whitespace-nowrap font-semibold">
            Sekwaticode admin
          </Link>
          <div className="hidden items-center gap-x-5 lg:flex">
            {MAIN.map(([href, text]) => (
              <Link
                key={href}
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className={active(href) ? "font-medium text-neutral-900" : "text-neutral-600 hover:text-neutral-900"}
              >
                {text}
              </Link>
            ))}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((o) => !o)}
                className={moreActive ? "font-medium text-neutral-900" : "text-neutral-600 hover:text-neutral-900"}
              >
                More ▾
              </button>
              {moreOpen && (
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                  {MORE.map(([href, text]) => (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active(href) ? "page" : undefined}
                      className={`block px-3 py-1.5 hover:bg-neutral-50 ${
                        active(href) ? "font-medium text-neutral-900" : "text-neutral-700"
                      }`}
                    >
                      {text}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </nav>

        <div className="flex min-w-0 items-center gap-3">
          <div className="hidden min-w-0 lg:block">{account}</div>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-100 lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
            Menu
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="admin-mobile-menu" className="border-t border-neutral-200 pb-4 pt-2 text-sm lg:hidden">
          <nav className="grid grid-cols-2 gap-1">
            {[...MAIN, ...MORE].map(([href, text]) => (
              <Link
                key={href}
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className={`rounded-md px-3 py-2.5 ${
                  active(href) ? "bg-neutral-100 font-medium text-neutral-900" : "text-neutral-700 hover:bg-neutral-50"
                }`}
              >
                {text}
              </Link>
            ))}
          </nav>
          <div className="mt-3 border-t border-neutral-200 pt-3">{account}</div>
        </div>
      )}
    </div>
  );
}
