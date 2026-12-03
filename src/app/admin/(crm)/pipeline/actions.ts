"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, formText } from "@/lib/auth";
import { LEAD_STATUSES, label, type ContactStatus } from "@/lib/crm/types";
import { UUID_RE } from "@/lib/portal/types";

export async function moveLead(contactId: string, status: string) {
  const supabase = await requireStaff();
  if (!UUID_RE.test(contactId) || !(LEAD_STATUSES as readonly ContactStatus[]).includes(status as ContactStatus)) return;

  const { data: before } = await supabase
    .from("contacts")
    .select("status")
    .eq("id", contactId)
    .eq("kind", "lead")
    .maybeSingle();
  if (!before || before.status === status) return;

  await supabase.from("contacts").update({ status }).eq("id", contactId).eq("kind", "lead");
  await supabase.from("activities").insert({
    contact_id: contactId,
    type: "note",
    body: `Moved from ${label(before.status)} to ${label(status)}.`,
  });

  revalidatePath("/admin", "layout");
}

export async function addFollowUp(contactId: string, _prev: { error?: string }, formData: FormData) {
  const supabase = await requireStaff();
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "") || "09:00";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Pick a date." };

  // Interpret the date/time as South African time (UTC+2, no daylight saving)
  const dueAt = new Date(`${date}T${time}:00+02:00`).toISOString();
  const { error } = await supabase
    .from("follow_ups")
    .insert({ contact_id: contactId, due_at: dueAt, note: formText(formData, "note", 1000) });
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return {};
}

export async function completeFollowUp(followUpId: string) {
  const supabase = await requireStaff();
  const { data } = await supabase
    .from("follow_ups")
    .update({ done_at: new Date().toISOString() })
    .eq("id", followUpId)
    .is("done_at", null)
    .select("contact_id, note")
    .maybeSingle();
  if (data) {
    await supabase.from("activities").insert({
      contact_id: data.contact_id,
      type: "note",
      body: `Follow-up done${data.note ? `: ${data.note}` : "."}`,
    });
  }
  revalidatePath("/admin", "layout");
}

export async function deleteFollowUp(followUpId: string) {
  const supabase = await requireStaff();
  await supabase.from("follow_ups").delete().eq("id", followUpId);
  revalidatePath("/admin", "layout");
}
