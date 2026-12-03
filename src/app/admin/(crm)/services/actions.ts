"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, formDate, formText } from "@/lib/auth";
import { UUID_RE } from "@/lib/portal/types";
import { advanceDate } from "@/lib/automation/daily";

type State = { error?: string; ok?: string };
const TYPES = ["domain", "hosting", "ssl", "email", "maintenance", "software", "other"];

function money(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

function parse(formData: FormData) {
  const name = formText(formData, "name", 200);
  if (!name) return { error: "Enter the domain or service name." } as const;
  const renews_on = formDate(formData, "renews_on");
  if (!renews_on) return { error: "Enter the renewal date." } as const;
  const type = String(formData.get("type") ?? "domain");
  const contact = String(formData.get("contact_id") ?? "");
  return {
    data: {
      name,
      renews_on,
      type: TYPES.includes(type) ? type : "other",
      provider: formText(formData, "provider", 100),
      contact_id: UUID_RE.test(contact) ? contact : null,
      cost: money(formData, "cost"),
      price: money(formData, "price"),
      auto_renew: formData.get("auto_renew") === "on",
      notify_client: formData.get("notify_client") === "on",
      notes: formText(formData, "notes", 2000),
    },
  } as const;
}

export async function createService(_prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const parsed = parse(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { error } = await supabase.from("services").insert(parsed.data);
  if (error) return { error: error.message };
  revalidatePath("/admin/services");
  return { ok: `Added ${parsed.data.name}.` };
}

export async function updateService(id: string, _prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const parsed = parse(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { error } = await supabase.from("services").update(parsed.data).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/services", "layout");
  redirect("/admin/services");
}

export async function markRenewed(id: string) {
  const supabase = await requireStaff();
  const { data: sv } = await supabase.from("services").select("renews_on, name, contact_id").eq("id", id).maybeSingle();
  if (!sv) return;
  const next = advanceDate(sv.renews_on, "yearly");
  await supabase.from("services").update({ renews_on: next }).eq("id", id);
  if (sv.contact_id) {
    await supabase.from("activities").insert({
      contact_id: sv.contact_id,
      type: "note",
      body: `${sv.name} renewed until ${next}.`,
    });
  }
  revalidatePath("/admin/services");
}

export async function archiveService(id: string) {
  const supabase = await requireStaff();
  await supabase.from("services").update({ active: false }).eq("id", id);
  revalidatePath("/admin/services", "layout");
  redirect("/admin/services");
}
