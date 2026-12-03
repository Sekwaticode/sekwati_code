import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BillingDocView } from "@/components/shared/billing-doc-view";
import { PrintButton } from "@/components/shared/print-button";
import type { BillingDoc, BusinessSettings, LineItem } from "@/lib/billing/types";
import { UUID_RE } from "@/lib/portal/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  if (!UUID_RE.test(params.id)) return { title: "Not found" };
  const supabase = createClient();
  const { data } = await supabase.from("billing_docs").select("number").eq("id", params.id).maybeSingle();
  // The title becomes the default file name when saving as PDF
  return { title: data?.number ?? "Document", robots: { index: false, follow: false } };
}

// Printable quote/invoice. Staff see any document; clients only their own sent ones (database rules).
export default async function PrintPage({ params }: { params: { id: string } }) {
  if (!UUID_RE.test(params.id)) notFound();
  const supabase = createClient();
  const [{ data }, { data: settings }] = await Promise.all([
    supabase.from("billing_docs").select("*, line_items(*)").eq("id", params.id).maybeSingle(),
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  if (!data) notFound();
  const doc = data as BillingDoc & { line_items: LineItem[] };

  return (
    <div className="min-h-screen bg-neutral-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[800px] justify-end px-4 print:hidden">
        <PrintButton />
      </div>
      <div className="shadow-sm print:shadow-none">
        <BillingDocView doc={doc} items={doc.line_items} settings={settings as BusinessSettings | null} />
      </div>
    </div>
  );
}
