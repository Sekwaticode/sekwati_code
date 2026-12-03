"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, formText } from "@/lib/auth";

export type SettingsState = { error?: string; ok?: string };

export async function saveSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const supabase = await requireStaff();
  const num = (key: string, fallback: number, min: number, max: number) => {
    const n = Number(formData.get(key));
    return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
  };

  const business_name = formText(formData, "business_name", 200);
  if (!business_name) return { error: "Business name is required." };

  const { error } = await supabase
    .from("business_settings")
    .update({
      business_name,
      email: formText(formData, "email", 200),
      phone: formText(formData, "phone", 50),
      address: formText(formData, "address", 1000),
      website: formText(formData, "website", 200),
      registration_number: formText(formData, "registration_number", 50),
      vat_registered: formData.get("vat_registered") === "on",
      vat_number: formText(formData, "vat_number", 50),
      vat_rate: num("vat_rate", 15, 0, 100),
      bank_name: formText(formData, "bank_name", 100),
      bank_account_name: formText(formData, "bank_account_name", 200),
      bank_account_type: formText(formData, "bank_account_type", 50),
      bank_account_number: formText(formData, "bank_account_number", 50),
      bank_branch_code: formText(formData, "bank_branch_code", 20),
      payment_terms_days: Math.round(num("payment_terms_days", 7, 0, 365)),
      quote_valid_days: Math.round(num("quote_valid_days", 30, 1, 365)),
      invoice_notes: formText(formData, "invoice_notes", 2000),
    })
    .eq("id", 1);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { ok: "Settings saved." };
}
