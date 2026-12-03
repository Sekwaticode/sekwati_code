"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, formDate, formText } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { UUID_RE } from "@/lib/portal/types";
import { parseItems, parseVatDiscount } from "@/lib/billing/parse";
import { generateRecurring } from "@/lib/automation/daily";

type State = { error?: string; ok?: string };
const FREQUENCIES = ["monthly", "quarterly", "yearly"];

async function parse(formData: FormData, supabase: Awaited<ReturnType<typeof requireStaff>>, requireContact: boolean) {
  const title = formText(formData, "title", 200);
  if (!title) return { error: "Give it a name, e.g. \"Monthly hosting & maintenance\"." } as const;
  const frequency = String(formData.get("frequency") ?? "monthly");
  if (!FREQUENCIES.includes(frequency)) return { error: "Choose how often." } as const;
  const next = formDate(formData, "next_run_date");
  if (!next) return { error: "Choose the date of the next invoice." } as const;
  const money = parseVatDiscount(formData);
  if (typeof money === "string") return { error: money } as const;
  const items = parseItems(formData.get("items"));
  if (typeof items === "string") return { error: items } as const;

  const data: Record<string, unknown> = {
    title,
    frequency,
    next_run_date: next,
    end_date: formDate(formData, "end_date"),
    auto_send: formData.get("auto_send") === "on",
    active: formData.get("active") !== "off",
    bill_to: formText(formData, "bill_to", 1000),
    notes: formText(formData, "notes", 3000),
    items,
    ...money,
  };

  if (requireContact) {
    const contactId = String(formData.get("contact_id") ?? "");
    if (!UUID_RE.test(contactId)) return { error: "Choose a client." } as const;
    data.contact_id = contactId;
    const projectId = String(formData.get("project_id") ?? "");
    if (UUID_RE.test(projectId)) {
      const { data: p } = await supabase.from("projects").select("contact_id").eq("id", projectId).maybeSingle();
      if (p?.contact_id !== contactId) return { error: "That project belongs to a different client." } as const;
      data.project_id = projectId;
    }
  }
  return { data } as const;
}

export async function createRecurring(_prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const parsed = await parse(formData, supabase, true);
  if ("error" in parsed) return { error: parsed.error };
  const { data, error } = await supabase.from("recurring_invoices").insert(parsed.data).select("id").single();
  if (error) return { error: error.message };
  revalidatePath("/admin/recurring");
  redirect(`/admin/recurring/${data.id}`);
}

export async function updateRecurring(id: string, _prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const parsed = await parse(formData, supabase, false);
  if ("error" in parsed) return { error: parsed.error };
  const { error } = await supabase.from("recurring_invoices").update(parsed.data).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/recurring", "layout");
  return { ok: "Saved." };
}

export async function deleteRecurring(id: string) {
  const supabase = await requireStaff();
  await supabase.from("recurring_invoices").delete().eq("id", id);
  revalidatePath("/admin/recurring");
  redirect("/admin/recurring");
}

/** Create this period's invoice right now, without changing the schedule. */
export async function generateNow(id: string) {
  await requireStaff();
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SECRET_KEY is not set.");
  const [{ data: r }, { data: s }] = await Promise.all([
    admin.from("recurring_invoices").select("*").eq("id", id).maybeSingle(),
    admin.from("business_settings").select("payment_terms_days").eq("id", 1).maybeSingle(),
  ]);
  if (!r) return;
  await generateRecurring(admin, r, s?.payment_terms_days ?? 7, { advance: false });
  revalidatePath("/admin", "layout");
}
