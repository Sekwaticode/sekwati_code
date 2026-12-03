"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, formDate, formText } from "@/lib/auth";
import { UUID_RE } from "@/lib/portal/types";
import { todayISO } from "@/lib/billing/types";

const EXPENSE_CATEGORIES_LIST =["hosting", "domain", "software", "contractor", "advertising", "equipment", "other"];

export async function addExpense(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const supabase = await requireStaff();
  const description = formText(formData, "description", 500);
  const amount = Number(formData.get("amount"));
  const category = String(formData.get("category") ?? "other");
  const project = String(formData.get("project_id") ?? "");
  if (!description) return { error: "What was it for?" };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter an amount above 0." };

  let contactId: string | null = null;
  if (UUID_RE.test(project)) {
    const { data: p } = await supabase.from("projects").select("contact_id").eq("id", project).maybeSingle();
    contactId = p?.contact_id ?? null;
  }

  const { error } = await supabase.from("expenses").insert({
    description,
    amount: Math.round(amount * 100) / 100,
    category: EXPENSE_CATEGORIES_LIST.includes(category) ? category : "other",
    spent_on: formDate(formData, "spent_on") ?? todayISO(),
    project_id: UUID_RE.test(project) ? project : null,
    contact_id: contactId,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
  if (UUID_RE.test(project)) revalidatePath(`/admin/projects/${project}`);
  return {};
}

export async function deleteExpense(id: string) {
  const supabase = await requireStaff();
  const { data } = await supabase.from("expenses").delete().eq("id", id).select("project_id").maybeSingle();
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
  if (data?.project_id) revalidatePath(`/admin/projects/${data.project_id}`);
}
