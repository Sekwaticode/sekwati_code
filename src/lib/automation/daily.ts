import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDaysISO, todayISO } from "@/lib/billing/types";
import { emailDocSent } from "@/lib/email/events";
import { day, link, notifyClient, notifyStaff, rand } from "@/lib/email/notify";

export type DailySummary = {
  ranAt: string;
  recurringCreated: string[];
  remindersSent: string[];
  renewalAlerts: string[];
  digestSent: boolean;
  errors: string[];
};

type Settings = {
  payment_terms_days: number;
  invoice_reminders: boolean;
  reminder_days_before: number;
  overdue_reminder_every_days: number;
  expiry_alert_days: number[];
  daily_digest: boolean;
};

export function advanceDate(dateISO: string, frequency: string) {
  const d = new Date(`${dateISO}T00:00:00Z`);
  const months = frequency === "yearly" ? 12 : frequency === "quarterly" ? 3 : 1;
  const dayOfMonth = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  // Keep the same day of the month where possible (31 Jan → 28/29 Feb)
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dayOfMonth, lastDay));
  return d.toISOString().slice(0, 10);
}

function daysBetween(fromISO: string, toISO: string) {
  return Math.round((new Date(`${toISO}T00:00:00Z`).getTime() - new Date(`${fromISO}T00:00:00Z`).getTime()) / 86_400_000);
}

type Recurring = {
  id: string;
  contact_id: string;
  project_id: string | null;
  title: string;
  frequency: string;
  next_run_date: string;
  end_date: string | null;
  auto_send: boolean;
  bill_to: string | null;
  vat_rate: number;
  discount: number;
  notes: string | null;
  items: { description: string; quantity: number; unit_price: number }[];
};

/** Create the invoice for one recurring schedule and move it to its next date. Returns the invoice number. */
export async function generateRecurring(
  admin: SupabaseClient,
  r: Recurring,
  termsDays: number,
  opts: { advance: boolean } = { advance: true }
): Promise<string | null> {
  const today = todayISO();

  if (opts.advance) {
    // Move the schedule forward first (only if nobody else did), so a retry can't double-bill
    let next = advanceDate(r.next_run_date, r.frequency);
    while (next <= today) next = advanceDate(next, r.frequency);
    const finished = r.end_date !== null && next > r.end_date;
    const { data: claimed } = await admin
      .from("recurring_invoices")
      .update({ next_run_date: next, last_run_at: new Date().toISOString(), active: !finished })
      .eq("id", r.id)
      .eq("next_run_date", r.next_run_date)
      .select("id");
    if (!claimed || claimed.length === 0) return null;
  } else {
    await admin.from("recurring_invoices").update({ last_run_at: new Date().toISOString() }).eq("id", r.id);
  }

  const { data: inv, error } = await admin
    .from("billing_docs")
    .insert({
      kind: "invoice",
      contact_id: r.contact_id,
      project_id: r.project_id,
      bill_to: r.bill_to,
      issue_date: today,
      due_date: addDaysISO(today, termsDays),
      vat_rate: r.vat_rate,
      discount: r.discount,
      notes: r.notes,
      recurring_id: r.id,
    })
    .select("id, number")
    .single();
  if (error || !inv) throw new Error(`Recurring "${r.title}": ${error?.message ?? "insert failed"}`);

  const items = (Array.isArray(r.items) ? r.items : []).map((it, i) => ({
    doc_id: inv.id,
    position: i,
    description: String(it.description).slice(0, 1000),
    quantity: Number(it.quantity) || 1,
    unit_price: Number(it.unit_price) || 0,
  }));
  if (items.length > 0) await admin.from("line_items").insert(items);

  if (r.auto_send) {
    await admin.from("billing_docs").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", inv.id);
    await emailDocSent(inv.id);
  }
  await admin.from("activities").insert({
    contact_id: r.contact_id,
    type: "note",
    body: `Recurring invoice ${inv.number} created (${r.title})${r.auto_send ? " and sent" : " as a draft"}.`,
  });
  return inv.number;
}

export async function runDaily(trigger: "schedule" | "manual"): Promise<DailySummary> {
  const summary: DailySummary = {
    ranAt: new Date().toISOString(),
    recurringCreated: [],
    remindersSent: [],
    renewalAlerts: [],
    digestSent: false,
    errors: [],
  };
  const admin = createAdminClient();
  if (!admin) {
    summary.errors.push("SUPABASE_SECRET_KEY is not set.");
    return summary;
  }

  const { data: s } = await admin.from("business_settings").select("*").eq("id", 1).maybeSingle();
  const settings = s as Settings | null;
  if (!settings) {
    summary.errors.push("Business settings not found. Run the database migrations.");
    return summary;
  }
  const today = todayISO();

  // 1. Recurring invoices
  try {
    const { data: due } = await admin
      .from("recurring_invoices")
      .select("*")
      .eq("active", true)
      .lte("next_run_date", today);
    for (const r of (due ?? []) as Recurring[]) {
      if (r.end_date && r.next_run_date > r.end_date) {
        await admin.from("recurring_invoices").update({ active: false }).eq("id", r.id);
        continue;
      }
      try {
        const number = await generateRecurring(admin, r, settings.payment_terms_days);
        if (number) summary.recurringCreated.push(`${number} (${r.title})`);
      } catch (e) {
        summary.errors.push(e instanceof Error ? e.message : String(e));
      }
    }
  } catch (e) {
    summary.errors.push(`Recurring: ${e instanceof Error ? e.message : String(e)}`);
  }

  // 2. Invoice reminders
  if (settings.invoice_reminders) {
    try {
      const { data: open } = await admin
        .from("billing_docs")
        .select("id, number, contact_id, due_date, balance, last_reminder_at, reminder_count")
        .eq("kind", "invoice")
        .in("status", ["sent", "partially_paid"])
        .not("due_date", "is", null);
      const everyMs = Math.max(1, settings.overdue_reminder_every_days) * 86_400_000;
      for (const inv of open ?? []) {
        const due = inv.due_date as string;
        const daysLeft = daysBetween(today, due);
        let kind: "soon" | "overdue" | null = null;
        if (daysLeft >= 0 && daysLeft <= settings.reminder_days_before && !inv.last_reminder_at) kind = "soon";
        if (daysLeft < 0 && (!inv.last_reminder_at || Date.now() - new Date(inv.last_reminder_at).getTime() >= everyMs)) {
          kind = "overdue";
        }
        if (!kind) continue;

        await admin
          .from("billing_docs")
          .update({ last_reminder_at: new Date().toISOString(), reminder_count: (inv.reminder_count ?? 0) + 1 })
          .eq("id", inv.id);
        const sent = await notifyClient(inv.contact_id, {
          kind: kind === "soon" ? "invoice_due_soon" : "invoice_overdue",
          subject:
            kind === "soon"
              ? `Reminder: invoice ${inv.number} is due ${daysLeft === 0 ? "today" : `on ${day(due)}`}`
              : `Overdue: invoice ${inv.number}`,
          heading: kind === "soon" ? "Friendly payment reminder" : "Your invoice is overdue",
          paragraphs: [
            kind === "soon"
              ? `Just a reminder that invoice ${inv.number} is due ${daysLeft === 0 ? "today" : `on ${day(due)}`}.`
              : `Invoice ${inv.number} was due on ${day(due)} and still has a balance. If you've already paid, thank you, and please ignore this email.`,
          ],
          details: [
            ["Invoice", inv.number],
            ["Balance due", rand(Number(inv.balance))],
            ["Due date", day(due)],
          ],
          button: { label: "View invoice", url: link(`/billing/${inv.id}/print`) },
        });
        if (sent > 0) summary.remindersSent.push(`${inv.number} (${kind === "soon" ? "due soon" : "overdue"})`);
      }
    } catch (e) {
      summary.errors.push(`Reminders: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // 3. Domain / hosting renewal alerts
  type Service = {
    id: string;
    name: string;
    type: string;
    provider: string | null;
    renews_on: string;
    price: number | null;
    auto_renew: boolean;
    notify_client: boolean;
    contact_id: string | null;
    contacts: { name: string } | null;
  };
  let upcoming: Service[] = [];
  let expired: Service[] = [];
  try {
    const thresholds = [...(settings.expiry_alert_days ?? [30, 14, 7, 1])].filter((d) => d >= 0).sort((a, b) => a - b);
    const maxDays = thresholds.length ? thresholds[thresholds.length - 1] : 30;
    const { data: services } = await admin
      .from("services")
      .select("id, name, type, provider, renews_on, price, auto_renew, notify_client, contact_id, contacts(name)")
      .eq("active", true)
      .lte("renews_on", addDaysISO(today, Math.max(maxDays, 30)))
      .order("renews_on");
    const all = (services ?? []) as unknown as Service[];
    expired = all.filter((sv) => sv.renews_on < today);
    upcoming = all.filter((sv) => sv.renews_on >= today);

    const toAlert: { sv: Service; daysLeft: number }[] = [];
    for (const sv of upcoming) {
      const daysLeft = daysBetween(today, sv.renews_on);
      const threshold = thresholds.find((d) => daysLeft <= d);
      if (threshold === undefined) continue;
      const { data: inserted } = await admin
        .from("service_alerts")
        .upsert({ service_id: sv.id, renews_on: sv.renews_on, days_before: threshold }, { onConflict: "service_id,renews_on,days_before", ignoreDuplicates: true })
        .select("service_id");
      if (inserted && inserted.length > 0) toAlert.push({ sv, daysLeft });
    }

    if (toAlert.length > 0) {
      await notifyStaff({
        kind: "renewal_alert",
        subject: `${toAlert.length} renewal${toAlert.length === 1 ? "" : "s"} coming up`,
        heading: "Upcoming renewals",
        paragraphs: ["These domains/services renew soon:"],
        details: toAlert.map(({ sv, daysLeft }) => [
          `${sv.name} (${sv.type})`,
          `${daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`} · ${sv.contacts?.name ?? "no client"}${sv.auto_renew ? " · auto-renews" : ""}`,
        ]),
        button: { label: "Open renewals", url: link("/admin/services") },
      });
      summary.renewalAlerts = toAlert.map(({ sv, daysLeft }) => `${sv.name} (${daysLeft}d)`);

      for (const { sv } of toAlert) {
        if (!sv.notify_client || !sv.contact_id) continue;
        await notifyClient(sv.contact_id, {
          kind: "renewal_client",
          subject: `Your ${sv.type} ${sv.name} renews on ${day(sv.renews_on)}`,
          heading: "Upcoming renewal",
          paragraphs: [
            `Your ${sv.type} "${sv.name}" renews on ${day(sv.renews_on)}.`,
            sv.price ? `The renewal fee is ${rand(Number(sv.price))}. We'll send an invoice.` : "We'll be in touch about renewing it.",
          ],
        });
      }
    }
  } catch (e) {
    summary.errors.push(`Renewals: ${e instanceof Error ? e.message : String(e)}`);
  }

  // 4. Morning digest for staff
  if (settings.daily_digest) {
    try {
      const endOfToday = new Date(`${today}T23:59:59+02:00`).toISOString();
      const [{ data: follow }, { data: tasks }, { data: overdueInv }, { count: openRequests }] = await Promise.all([
        admin
          .from("follow_ups")
          .select("due_at, note, contacts(name)")
          .is("done_at", null)
          .lte("due_at", endOfToday)
          .order("due_at")
          .limit(25),
        admin
          .from("tasks")
          .select("title, due_date, projects(name)")
          .eq("done", false)
          .lte("due_date", today)
          .order("due_date")
          .limit(25),
        admin
          .from("billing_docs")
          .select("number, balance, due_date, contacts(name)")
          .eq("kind", "invoice")
          .in("status", ["sent", "partially_paid"])
          .lt("due_date", today)
          .order("due_date"),
        admin.from("requests").select("id", { count: "exact", head: true }).eq("status", "open"),
      ]);

      type Named = { name: string } | null;
      const lines: [string, string][] = [];
      for (const f of (follow ?? []) as unknown as { due_at: string; note: string | null; contacts: Named }[]) {
        lines.push(["Follow up", `${f.contacts?.name ?? "?"}${f.note ? `: ${f.note}` : ""}`]);
      }
      for (const t of (tasks ?? []) as unknown as { title: string; due_date: string; projects: Named }[]) {
        lines.push([t.due_date < today ? "Task (overdue)" : "Task", `${t.title} · ${t.projects?.name ?? ""}`]);
      }
      for (const i of (overdueInv ?? []) as unknown as { number: string; balance: number; due_date: string; contacts: Named }[]) {
        lines.push(["Overdue invoice", `${i.number} · ${i.contacts?.name ?? ""} · ${rand(Number(i.balance))}`]);
      }
      for (const sv of expired) lines.push(["Expired renewal", `${sv.name} (${day(sv.renews_on)})`]);
      if (openRequests) lines.push(["New requests", `${openRequests} waiting for a reply`]);
      for (const r of summary.recurringCreated) lines.push(["Recurring invoice", r]);
      for (const r of summary.remindersSent) lines.push(["Reminder sent", r]);

      if (lines.length > 0) {
        await notifyStaff({
          kind: "daily_digest",
          subject: `Today: ${lines.length} item${lines.length === 1 ? "" : "s"} for Sekwaticode`,
          heading: `Your day, ${day(today)}`,
          paragraphs: ["Here's what needs attention today:"],
          details: lines.slice(0, 60),
          button: { label: "Open admin", url: link("/admin") },
        });
        summary.digestSent = true;
      }
    } catch (e) {
      summary.errors.push(`Digest: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  await admin.from("automation_runs").insert({ trigger, summary });
  return summary;
}
