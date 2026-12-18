import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ImportLeadsButton, OutreachList, type OutreachLead } from "@/components/admin/outreach-list";
import { OutreachError } from "@/components/admin/outreach-error";
import { findOutreachList } from "@/lib/outreach-lists";

export default async function OutreachListPage({ params }: { params: { list: string } }) {
  const list = findOutreachList(params.list);
  if (!list) notFound();

  const supabase = createClient();
  const { data, error } = await supabase
    .from("outreach_leads")
    .select("id, name, practice, mobile, town, ncr_number, registered_on, message, contacted_at, contact_id")
    .eq("list_name", list.listName)
    .order("contacted_at", { ascending: false, nullsFirst: true })
    .order("id", { ascending: false });
  const leads = (data ?? []) as OutreachLead[];
  const have = new Set(leads.map((l) => l.id));
  const missing = list.seed.filter((l) => !have.has(l.id)).length;

  return (
    <div className="space-y-6">
      <Link href="/admin/outreach" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All lead lists
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tablet:text-2xl">{list.title}</h1>
          <p className="max-w-2xl text-sm text-neutral-500">
            Press <strong>Open in WhatsApp</strong> to open the message ready to send: the lead is saved as contacted
            straight away and added to Contacts and the Pipeline with a WhatsApp activity.
          </p>
        </div>
        {missing > 0 && !error && <ImportLeadsButton list={list.slug} missing={missing} />}
      </div>

      {error ? (
        <OutreachError message={error.message} />
      ) : leads.length ? (
        <OutreachList key={list.slug} leads={leads} />
      ) : (
        <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          No leads yet. Press <strong>Import</strong> above to load this list.
        </p>
      )}
    </div>
  );
}
