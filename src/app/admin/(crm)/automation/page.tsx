import { CheckCircle2, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Pill } from "@/components/shared/badges";
import {
  AutomationSettingsForm,
  RunNowButton,
  TestEmailButton,
  type AutomationSettings,
} from "@/components/admin/automation-forms";
import { formatDate } from "@/lib/crm/types";
import { humanize } from "@/lib/portal/types";
import type { DailySummary } from "@/lib/automation/daily";

export default async function AutomationPage() {
  const supabase = createClient();
  const [{ data: settings }, { data: templates }, { data: emails }, { data: runs }] = await Promise.all([
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("project_templates").select("id, name").order("name"),
    supabase.from("email_log").select("*").order("created_at", { ascending: false }).limit(40),
    supabase.from("automation_runs").select("*").order("created_at", { ascending: false }).limit(10),
  ]);

  const checks: [string, boolean, string][] = [
    ["Database updated for Phase 3", Boolean(settings && "notify_email" in settings), "Run supabase/migrations/0004_automation.sql"],
    ["Server key (SUPABASE_SECRET_KEY)", Boolean(process.env.SUPABASE_SECRET_KEY), "Needed for emails and the daily job"],
    ["Email provider key (RESEND_API_KEY)", Boolean(process.env.RESEND_API_KEY), "Create a free key at resend.com"],
    ["Sender address (EMAIL_FROM)", Boolean(process.env.EMAIL_FROM), 'e.g. "Sekwaticode <hello@yourdomain.co.za>"'],
    ["Daily job secret (CRON_SECRET)", Boolean(process.env.CRON_SECRET), "Any long random string, set in Netlify"],
    ["Site address (SITE_URL)", Boolean(process.env.SITE_URL || process.env.URL), "Used for links in emails"],
  ];

  if (!settings || !("notify_email" in settings)) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-semibold">Automation</h1>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Run <code>supabase/migrations/0004_automation.sql</code> in the Supabase SQL Editor, then refresh.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Automation</h1>
        <p className="text-sm text-neutral-500">
          Emails, reminders, recurring invoices and renewal alerts. The daily job runs every morning at 07:00.
        </p>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Setup checklist</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {checks.map(([label, ok, hint]) => (
            <li key={label} className="flex items-start gap-2">
              {ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Done" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-label="Missing" />
              )}
              <span>
                {label}
                {!ok && <span className="block text-xs text-neutral-500">{hint}</span>}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-start gap-6">
          <RunNowButton />
          <TestEmailButton />
        </div>
      </section>

      <AutomationSettingsForm settings={settings as AutomationSettings} templates={templates ?? []} />

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Recent daily runs</h2>
        <ul className="mt-3 divide-y divide-neutral-100 text-sm">
          {(runs ?? []).map((r) => {
            const s = r.summary as DailySummary;
            return (
              <li key={r.id} className="py-2">
                <span className="font-medium">{formatDate(r.created_at)}</span>
                <span className="text-neutral-500"> · {r.trigger === "manual" ? "manual" : "scheduled"}</span>
                <span className="block text-xs text-neutral-600">
                  {s.recurringCreated?.length ?? 0} recurring · {s.remindersSent?.length ?? 0} reminders ·{" "}
                  {s.renewalAlerts?.length ?? 0} renewal alerts · summary {s.digestSent ? "sent" : "not needed"}
                  {s.errors?.length ? ` · problems: ${s.errors.join("; ")}` : ""}
                </span>
              </li>
            );
          })}
          {(runs ?? []).length === 0 && <li className="py-2 text-neutral-500">No runs yet.</li>}
        </ul>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Email log</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-neutral-500">
              <tr>
                <th className="py-2 pr-3 font-medium">When</th>
                <th className="py-2 pr-3 font-medium">To</th>
                <th className="py-2 pr-3 font-medium">Subject</th>
                <th className="py-2 font-medium">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {(emails ?? []).map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="whitespace-nowrap py-2 pr-3 text-neutral-500">{formatDate(e.created_at)}</td>
                  <td className="py-2 pr-3">{e.to_email}</td>
                  <td className="py-2 pr-3">
                    {e.subject}
                    <span className="block text-xs text-neutral-400">{humanize(e.kind)}</span>
                  </td>
                  <td className="py-2">
                    <Pill
                      value={e.status === "sent" ? "approved" : e.status === "failed" ? "urgent" : "pending"}
                      labels={{ approved: "Sent", urgent: "Failed", pending: "Skipped" }}
                    />
                    {e.error && <span className="block min-w-[160px] max-w-[220px] text-xs text-neutral-500">{e.error}</span>}
                  </td>
                </tr>
              ))}
              {(emails ?? []).length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-neutral-500">
                    No emails yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
