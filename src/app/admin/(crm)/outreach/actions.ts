"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import debtCounsellors from "@/data/outreach/debt-counsellors.json";

type SeedLead = {
  id: string;
  name: string;
  practice: string | null;
  mobile: string;
  town: string | null;
  ncr_number: string | null;
  registered_on: string | null;
  message: string;
  contacted: boolean;
};

const LIST_NAME = "Debt counsellors (NCR)";

function refresh() {
  revalidatePath("/admin/outreach");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin");
}

/** Loads the bundled lead list into Supabase. Leads already there are left untouched. */
export async function importLeads(): Promise<{ error?: string; ok?: string }> {
  const supabase = await requireStaff();
  const seed = debtCounsellors as SeedLead[];

  const { data: existing, error: readError } = await supabase.from("outreach_leads").select("id");
  if (readError) return { error: readError.message };
  const have = new Set((existing ?? []).map((r) => r.id as string));
  const fresh = seed.filter((l) => !have.has(l.id));
  if (!fresh.length) return { ok: "All leads are already imported." };

  for (let i = 0; i < fresh.length; i += 100) {
    const { error } = await supabase.from("outreach_leads").upsert(
      fresh.slice(i, i + 100).map(({ contacted: _c, ...l }) => ({ ...l, list_name: LIST_NAME })),
      { onConflict: "id", ignoreDuplicates: true }
    );
    if (error) return { error: error.message };
  }

  // Leads you had already messaged from the old page: mark them (and create their CRM contacts) too.
  const done = fresh.filter((l) => l.contacted);
  for (let i = 0; i < done.length; i += 10) {
    const results = await Promise.all(
      done.slice(i, i + 10).map((l) => supabase.rpc("mark_outreach_contacted", { p_id: l.id }))
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) return { error: failed.error.message };
  }

  refresh();
  return { ok: `Imported ${fresh.length} leads (${done.length} already contacted).` };
}

/** Called when you open a lead in WhatsApp: marks it contacted and creates/links its CRM contact. */
export async function markLeadContacted(id: string): Promise<{ error?: string; contactId?: string }> {
  const supabase = await requireStaff();
  const { data, error } = await supabase.rpc("mark_outreach_contacted", { p_id: String(id).slice(0, 100) });
  if (error) return { error: error.message };
  refresh();
  return { contactId: data as string };
}

/** Undo "contacted" on the outreach list. The CRM contact and its history are kept. */
export async function unmarkLeadContacted(id: string): Promise<{ error?: string }> {
  const supabase = await requireStaff();
  const { error } = await supabase
    .from("outreach_leads")
    .update({ contacted_at: null, contacted_by: null })
    .eq("id", String(id).slice(0, 100));
  if (error) return { error: error.message };
  revalidatePath("/admin/outreach");
  return {};
}
