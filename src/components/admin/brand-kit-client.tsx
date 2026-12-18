"use client";

import { useState } from "react";
import type { KitLogo } from "@/lib/brand-kit";

const fileHref = (path: string) => `/admin/brand-kit/file?path=${encodeURIComponent(path)}&download=1`;

function useToast() {
  const [message, setMessage] = useState("");
  const show = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage((m) => (m === text ? "" : m)), 2400);
  };
  const toast = (
    <span
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-opacity ${message ? "opacity-100" : "opacity-0"}`}
    >
      {message}
    </span>
  );
  return { show, toast };
}

export function CopyButton({ text, className, children }: { text: string; className?: string; children: React.ReactNode }) {
  const { show, toast } = useToast();
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => show("Copied"),
            () => show("Copy was blocked by the browser"),
          )
        }
      >
        {children}
      </button>
      {toast}
    </>
  );
}

/** Copies the signature as formatted HTML, so it pastes into Gmail or Outlook with its layout. */
export function CopySignatureButton({ html }: { html: string }) {
  const { show, toast } = useToast();
  const copy = async () => {
    const body = html.match(/<!-- ===== START SIGNATURE ===== -->([\s\S]*?)<!-- ===== END SIGNATURE ===== -->/)?.[1] ?? html;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([body], { type: "text/html" }),
          "text/plain": new Blob(["Lebogang Sekwati · Sekwaticode · info@sekwaticode.com · 069 673 1098 · sekwaticode.com"], {
            type: "text/plain",
          }),
        }),
      ]);
      show("Signature copied. Paste it into Gmail or Outlook.");
    } catch {
      await navigator.clipboard.writeText(html).catch(() => {});
      show("Copied the HTML code instead");
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex h-9 items-center rounded-md bg-neutral-900 px-3 text-sm font-medium text-white hover:bg-neutral-700"
      >
        Copy signature
      </button>
      {toast}
    </>
  );
}

const GROUPS = ["All", "Horizontal", "Square", "Stacked"];

export function LogoGrid({ logos, filter = false }: { logos: (KitLogo & { url?: string })[]; filter?: boolean }) {
  const [group, setGroup] = useState("All");
  const shown = logos.filter((l) => group === "All" || l.group === group);

  return (
    <>
      {filter && (
        <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter logos">
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className="h-8 rounded-full border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-600 aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
            >
              {g}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 lg:grid-cols-3">
        {shown.map((logo) => (
          <div key={logo.preview} className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <div
              className="grid aspect-[4/3] place-items-center border-b border-neutral-200 p-6"
              style={
                logo.transparent
                  ? { background: "repeating-conic-gradient(#2a2a2a 0 25%, #1a1a1a 0 50%) 0 0 / 18px 18px" }
                  : { background: "#000" }
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.url} alt={logo.name} loading="lazy" className="max-h-full max-w-full object-contain" />
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <h3 className="font-medium">{logo.name}</h3>
                <p className="text-sm text-neutral-500">{logo.sub}</p>
              </div>
              <div className="mt-auto flex flex-wrap gap-1.5">
                {logo.files.map(([label, path]) => (
                  <a
                    key={path}
                    href={fileHref(path)}
                    className="inline-flex h-8 items-center rounded-full border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:border-neutral-900 hover:text-neutral-900"
                  >
                    {label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
