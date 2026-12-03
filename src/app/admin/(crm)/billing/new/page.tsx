import { createClient } from "@/lib/supabase/server";
import { BillingForm } from "@/components/admin/billing-form";
import { addDaysISO, todayISO, type BusinessSettings } from "@/lib/billing/types";
import { createDoc } from "../actions";

export default async function NewBillingDocPage({
  searchParams,
}: {
  searchParams: { kind?: string; contact?: string; project?: string; desc?: string; price?: string };
}) {
  const kind = searchParams.kind === "quote" ? "quote" : "invoice";
  const supabase = createClient();
  const [{ data: contacts }, { data: projects }, { data: settingsData }, { data: templates }] = await Promise.all([
    supabase.from("contacts").select("id, name, company, email, phone").order("name"),
    supabase.from("projects").select("id, name, contact_id").order("name"),
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("project_templates").select("id, name").order("name"),
  ]);
  const settings = settingsData as (BusinessSettings & { auto_project_template_id?: string | null }) | null;

  const fromProject = projects?.find((p) => p.id === searchParams.project);
  const contactId = fromProject?.contact_id ?? searchParams.contact;
  const today = todayISO();

  // Optional pre-filled line, e.g. from a domain renewal
  const price = Number(searchParams.price);
  const prefill = searchParams.desc
    ? [{ description: searchParams.desc.slice(0, 500), quantity: 1, unit_price: Number.isFinite(price) ? price : 0 }]
    : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold">New {kind}</h1>
      <BillingForm
        kind={kind}
        action={createDoc}
        contacts={contacts ?? []}
        projects={projects ?? []}
        templates={templates ?? []}
        defaults={{
          contact_id: contactId,
          project_id: fromProject?.id,
          issue_date: today,
          due_date: addDaysISO(today, kind === "quote" ? settings?.quote_valid_days ?? 30 : settings?.payment_terms_days ?? 7),
          vat_rate: settings?.vat_registered ? Number(settings.vat_rate) : 0,
          discount: 0,
          notes: kind === "invoice" ? settings?.invoice_notes ?? "" : "",
          items: prefill,
          create_project_on_payment: false,
          project_template_id: settings?.auto_project_template_id ?? null,
        }}
        cancelHref={fromProject ? `/admin/projects/${fromProject.id}` : `/admin/billing?kind=${kind}`}
      />
    </div>
  );
}
