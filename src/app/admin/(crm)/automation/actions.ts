"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, formText } from "@/lib/auth";
import { UUID_RE } from "@/lib/portal/types";
import { runDaily, type DailySummary } from "@/lib/automation/daily";
import { notifyStaff, link } from "@/lib/email/notify";

type State = { error?: string; ok?: string };

export async function saveAutomationSettings(_prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const int = (key: string, fallback: number, min: number, max: number) => {
    const n = Math.round(Number(formData.get(key)));
    return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
  };
  const notifyEmail = formText(formData, "notify_email", 200);
  if (notifyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail)) return { error: "Notification email looks wrong." };

  const alertDays = String(formData.get("expiry_alert_days") ?? "")
    .split(/[,\s]+/)
    .map((d) => Math.round(Number(d)))
    .filter((d) => Number.isFinite(d) && d >= 0 && d <= 365);
  const template = String(formData.get("auto_project_template_id") ?? "");
  const trigger = formData.get("auto_project_trigger") === "paid_in_full" ? "paid_in_full" : "first_payment";

  const { error } = await supabase
    .from("business_settings")
    .update({
      notify_email: notifyEmail,
      email_clients: formData.get("email_clients") === "on",
      daily_digest: formData.get("daily_digest") === "on",
      invoice_reminders: formData.get("invoice_reminders") === "on",
      reminder_days_before: int("reminder_days_before", 3, 0, 60),
      overdue_reminder_every_days: int("overdue_reminder_every_days", 7, 1, 90),
      auto_project_on_payment: formData.get("auto_project_on_payment") === "on",
      auto_project_trigger: trigger,
      auto_project_template_id: UUID_RE.test(template) ? template : null,
      expiry_alert_days: alertDays.length ? Array.from(new Set(alertDays)).sort((a, b) => b - a) : [30, 14, 7, 1],
    })
    .eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/admin/automation");
  return { ok: "Saved." };
}

export async function runNow(_prev: { summary?: DailySummary; error?: string }): Promise<{ summary?: DailySummary; error?: string }> {
  await requireStaff();
  try {
    const summary = await runDaily("manual");
    revalidatePath("/admin", "layout");
    return { summary };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Run failed." };
  }
}

export async function sendTestEmail(_prev: State): Promise<State> {
  await requireStaff();
  await notifyStaff({
    kind: "test",
    subject: "Test email from your Sekwaticode admin",
    heading: "Email is working",
    paragraphs: ["If you're reading this, notifications are set up correctly."],
    button: { label: "Open admin", url: link("/admin") },
  });
  revalidatePath("/admin/automation");
  return { ok: "Test email attempted. Check the email log below for the result." };
}
