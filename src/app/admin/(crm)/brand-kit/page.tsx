import type { Metadata } from "next";
import { getBrandKit, type KitDoc, type KitFile, type KitLogo } from "@/lib/brand-kit";
import { CopyButton, CopySignatureButton, LogoGrid } from "@/components/admin/brand-kit-client";

export const metadata: Metadata = { title: "Brand kit | Sekwaticode admin" };
export const dynamic = "force-dynamic";

const COLOURS = [
  ["Lime", "#C6FF00", "CODE, accents, buttons"],
  ["Black", "#000000", "Backgrounds, header bands"],
  ["White", "#FFFFFF", "SEKWATI, text on black"],
  ["Ink", "#0B0B0B", "Body text on documents"],
] as const;

const fileHref = (path: string, download = false) =>
  `/admin/brand-kit/file?path=${encodeURIComponent(path)}${download ? "&download=1" : ""}`;

function FileChips({ files }: { files: KitFile[] }) {
  return (
    <div className="mt-auto flex flex-wrap gap-1.5">
      {files.map(([label, path]) => (
        <a
          key={path}
          href={fileHref(path, true)}
          className="inline-flex h-8 items-center rounded-full border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:border-neutral-900 hover:text-neutral-900"
        >
          {label}
        </a>
      ))}
    </div>
  );
}

function Section({ id, title, text, children }: { id: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-neutral-200 pt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-neutral-500">{text}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function DocGrid({ docs, urls }: { docs: KitDoc[]; urls: Record<string, string> }) {
  return (
    <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 lg:grid-cols-3">
      {docs.map((doc) => (
        <div key={doc.open} className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <a href={fileHref(doc.open)} target="_blank" rel="noopener" className="block h-64 overflow-hidden border-b border-neutral-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[doc.thumb]} alt={`${doc.title} preview`} loading="lazy" className="w-full" />
          </a>
          <div className="flex flex-1 flex-col gap-3 p-4">
            <div>
              <p className="font-mono text-xs text-neutral-500">{doc.no}</p>
              <h3 className="mt-0.5 font-medium">{doc.title}</h3>
              <p className="text-sm text-neutral-500">
                {doc.client}
                {doc.date && ` · ${doc.date}`}
              </p>
            </div>
            <div className="mt-auto flex flex-wrap gap-1.5">
              <a
                href={fileHref(doc.open)}
                target="_blank"
                rel="noopener"
                className="inline-flex h-8 items-center rounded-full bg-neutral-900 px-3 text-xs font-medium text-white hover:bg-neutral-700"
              >
                Open
              </a>
              <FileChips files={doc.files} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function BrandKitPage() {
  const kit = await getBrandKit();

  if ("error" in kit) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        {kit.error === "missing" ? (
          <>
            <p className="font-medium">The brand kit hasn&apos;t been uploaded yet.</p>
            <p className="mt-1">
              From the project folder, run <code>node --env-file=.env.local scripts/upload-brand-kit.mjs</code>.
            </p>
          </>
        ) : (
          <p>The brand kit needs a staff account and the SUPABASE_SECRET_KEY environment variable.</p>
        )}
      </div>
    );
  }

  const { manifest, urls, signatureHtml } = kit;
  const withUrls = (logos: KitLogo[]) => logos.map((l) => ({ ...l, url: urls[l.preview] }));

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Brand kit</h1>
          <p className="mt-1 max-w-2xl text-sm text-neutral-500">
            Logos, icons, colours, the email signature, blank quote and invoice templates, and every quote and
            invoice so far. Only staff can see this page and its files.
          </p>
        </div>
        <a
          href={fileHref(manifest.guide, true)}
          className="inline-flex h-9 items-center rounded-md border border-neutral-200 bg-white px-3 text-sm hover:border-neutral-900"
        >
          Logo guide (.md)
        </a>
      </div>

      <nav className="flex flex-wrap gap-2 text-sm">
        {[
          ["logos", "Logos"],
          ["icons", "Icons"],
          ["colours", "Colours and type"],
          ["signature", "Email signature"],
          ["templates", "Templates"],
          ["quotes", "Quotes"],
          ["invoices", "Invoices"],
          ["marketing", "Marketing"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-neutral-600 hover:text-neutral-900">
            {label}
          </a>
        ))}
      </nav>

      <Section
        id="logos"
        title="Logos"
        text="Three lockups in three colourways. “On black” files carry their own black background; transparent ones are for your own dark background. On white paper, put the logo inside a black box."
      >
        <LogoGrid logos={withUrls(manifest.lockups)} filter />
      </Section>

      <Section id="icons" title="Icons and banner" text="App icons, profile pictures, favicons and the social link preview.">
        <LogoGrid logos={withUrls(manifest.icons)} />
      </Section>

      <Section id="colours" title="Colours and type" text="Click a colour to copy its hex code.">
        <div className="grid grid-cols-1 gap-3 tablet:grid-cols-2 lg:grid-cols-4">
          {COLOURS.map(([name, hex, use]) => (
            <CopyButton key={hex} text={hex} className="overflow-hidden rounded-xl border border-neutral-200 bg-white text-left">
              <span className="block h-20 border-b border-neutral-200" style={{ background: hex }} />
              <span className="block p-3 text-sm">
                <b>{name}</b> <span className="font-mono text-neutral-500">{hex}</span>
                <span className="block text-neutral-500">{use}</span>
              </span>
            </CopyButton>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 tablet:grid-cols-2">
          <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm">
            <p className="text-neutral-500">Wordmark and headings</p>
            <p className="my-1 text-3xl font-black uppercase tracking-tight">
              Sekwati<span className="rounded bg-black px-1 text-[#C6FF00]">Code</span>
            </p>
            <p className="text-neutral-500">Unbounded Black, capitals.</p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm">
            <p className="text-neutral-500">Body text</p>
            <p className="my-1 text-3xl font-bold">DM Sans</p>
            <p className="text-neutral-500">Quotes, invoices, emails and the website. Regular 400, Medium 500, Bold 700.</p>
          </div>
        </div>
      </Section>

      <Section
        id="signature"
        title="Email signature"
        text="Copy the signature, then paste it into Gmail (Settings, See all settings, Signature) or Outlook (Settings, Mail, Compose and reply). The logo loads from sekwaticode.com/email/sekwaticode-logo.png, so it shows in every inbox."
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr] lg:items-start">
          <div className="rounded-xl border border-neutral-200 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[manifest.signature.preview]} alt="Email signature preview" className="w-full" />
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <CopySignatureButton html={signatureHtml} />
              <CopyButton
                text={signatureHtml}
                className="inline-flex h-9 items-center rounded-md border border-neutral-200 bg-white px-3 text-sm hover:border-neutral-900"
              >
                Copy HTML code
              </CopyButton>
            </div>
            <FileChips
              files={[
                ["Signature HTML", manifest.signature.html],
                ["Signature logo PNG", manifest.signature.logo],
                ["Preview PNG", manifest.signature.preview],
              ]}
            />
            <p className="text-xs text-neutral-500">The Instagram and LinkedIn links in the signature are still placeholders.</p>
          </div>
        </div>
      </Section>

      <Section
        id="templates"
        title="Blank templates"
        text="Branded quote and invoice with every client detail highlighted in yellow. Replace the highlights, then print to PDF."
      >
        <DocGrid docs={manifest.templates} urls={urls} />
      </Section>

      <Section id="quotes" title="Quotes" text="Every quote sent so far, newest first.">
        <DocGrid docs={manifest.quotes} urls={urls} />
      </Section>

      <Section id="invoices" title="Invoices" text="Issued invoices, newest first.">
        <DocGrid docs={manifest.invoices} urls={urls} />
      </Section>

      <Section id="marketing" title="Marketing and emails" text="The website ad and a client email that uses the signature.">
        <DocGrid docs={manifest.marketing} urls={urls} />
      </Section>
    </div>
  );
}
