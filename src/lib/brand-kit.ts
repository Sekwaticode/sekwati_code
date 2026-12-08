import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * The brand kit (logos, icons, email signature, quote and invoice templates,
 * past quotes and invoices) lives in the private "brand-kit" storage bucket.
 * The bucket has no storage policies, so only the server can read it, and only
 * after checking the signed-in user is staff. Upload or refresh it with
 * `node --env-file=.env.local scripts/upload-brand-kit.mjs`.
 */
export const BRAND_KIT_BUCKET = "brand-kit";

/** [label, path in the bucket] */
export type KitFile = [string, string];

export type KitLogo = {
  group?: string;
  name: string;
  sub: string;
  preview: string;
  transparent?: boolean;
  files: KitFile[];
};

export type KitDoc = {
  no: string;
  title: string;
  client: string;
  date: string;
  thumb: string;
  open: string;
  files: KitFile[];
};

export type BrandKitManifest = {
  lockups: KitLogo[];
  icons: KitLogo[];
  templates: KitDoc[];
  quotes: KitDoc[];
  invoices: KitDoc[];
  marketing: KitDoc[];
  signature: { html: string; preview: string; logo: string };
  guide: string;
};

/** A safe bucket path: folders and file names made of letters, digits, dots, dashes and underscores. */
export const KIT_PATH_RE = /^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+(?:\.[a-z0-9]+)+$/i;

/** True when the signed-in user is staff. */
export async function isStaff() {
  const supabase = createClient();
  const { data } = await supabase.rpc("is_staff");
  return Boolean(data);
}

/** The storage client, for staff only. Returns null when the user is not staff or the secret key is missing. */
export async function brandKitStorage() {
  if (!(await isStaff())) return null;
  return createAdminClient()?.storage.from(BRAND_KIT_BUCKET) ?? null;
}

export async function getBrandKit() {
  const storage = await brandKitStorage();
  if (!storage) return { error: "unavailable" as const };

  const { data: blob, error } = await storage.download("manifest.json");
  if (error || !blob) return { error: "missing" as const };
  const manifest = JSON.parse(await blob.text()) as BrandKitManifest;

  // One batch of short-lived links for every preview image on the page.
  const previews = [
    ...manifest.lockups.map((l) => l.preview),
    ...manifest.icons.map((l) => l.preview),
    ...[...manifest.templates, ...manifest.quotes, ...manifest.invoices, ...manifest.marketing].map((d) => d.thumb),
    manifest.signature.preview,
  ];
  const { data: signed } = await storage.createSignedUrls(previews, 60 * 60);
  const urls: Record<string, string> = {};
  signed?.forEach((s) => {
    if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
  });

  const { data: sig } = await storage.download(manifest.signature.html);
  const signatureHtml = sig ? await sig.text() : "";

  return { manifest, urls, signatureHtml };
}
