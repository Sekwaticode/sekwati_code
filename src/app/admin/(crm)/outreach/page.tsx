import { createClient } from "@/lib/supabase/server";
import { ImportLeadsButton, OutreachList, type OutreachLead } from "@/components/admin/outreach-list";
import debtCounsellors from "@/data/outreach/debt-counsellors.json";

export default async function OutreachPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("outreach_leads")
    .select("id, name, practice, mobile, town, ncr_number, registered_on, message, contacted_at, contact_id")
    .order("contacted_at", { ascending: false, nullsFirst: true })
    .order("id", { ascending: false });
  const leads = (data ?? []) as OutreachLead[];
  const have = new Set(leads.map((l) => l.id));
  const missing = (debtCounsellors as { id: string }[]).filter((l) => !have.has(l.id)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tablet:text-2xl">WhatsApp outreach</h1>
          <p className="max-w-2xl text-sm text-neutral-500">
            NCR-registered debt counsellors. Press <strong>Open in WhatsApp</strong> to open the message ready to send:
            the lead is saved as contacted straight away and added to Contacts and the Pipeline with a WhatsApp
            activity.
          </p>
        </div>
        {missing > 0 && !error && <ImportLeadsButton missing={missing} />}
      </div>

      {error ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Couldn&apos;t load leads: {error.message}. Have you run <code className="break-all">supabase/migrations/0005_outreach.sql</code>{" "}
          in Supabase?
        </div>
      ) : leads.length ? (
        <OutreachList leads={leads} />
      ) : (
        <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          No leads yet. Press <strong>Import</strong> above to load the debt counsellor list.
        </p>
      )}
    </div>
  );
}
