"use client";

import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "./submit-button";
import { selectClass } from "./styles";
import { runNow, saveAutomationSettings, sendTestEmail } from "@/app/admin/(crm)/automation/actions";

export type AutomationSettings = {
  notify_email: string | null;
  email: string | null;
  email_clients: boolean;
  daily_digest: boolean;
  invoice_reminders: boolean;
  reminder_days_before: number;
  overdue_reminder_every_days: number;
  auto_project_on_payment: boolean;
  auto_project_trigger: string;
  auto_project_template_id: string | null;
  expiry_alert_days: number[];
};

export function AutomationSettingsForm({
  settings,
  templates,
}: {
  settings: AutomationSettings;
  templates: { id: string; name: string }[];
}) {
  const [state, action] = useFormState(saveAutomationSettings, {});
  const check = (name: keyof AutomationSettings, text: string, hint?: string) => (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={Boolean(settings[name])} className="mt-0.5 h-4 w-4" />
      <span>
        {text}
        {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
      </span>
    </label>
  );

  return (
    <form action={action} className="space-y-6">
      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Emails</h2>
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="notify_email">Send my notifications to</Label>
          <Input
            id="notify_email"
            name="notify_email"
            type="email"
            defaultValue={settings.notify_email ?? ""}
            placeholder={settings.email ?? "you@yourbusiness.co.za"}
          />
          <p className="text-xs text-neutral-500">Leave empty to use the business email from Settings.</p>
        </div>
        {check("email_clients", "Email clients automatically", "Invoices and quotes when sent, receipts, milestone approvals, replies and contracts.")}
        {check("daily_digest", "Send me a morning summary", "Follow-ups, tasks, overdue invoices, renewals and new requests (07:00).")}
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Invoice reminders</h2>
        {check("invoice_reminders", "Remind clients about unpaid invoices")}
        <div className="grid grid-cols-1 max-w-lg gap-4 tablet:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reminder_days_before">Reminder before due date (days)</Label>
            <Input id="reminder_days_before" name="reminder_days_before" type="number" min={0} max={60} defaultValue={settings.reminder_days_before} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="overdue_reminder_every_days">When overdue, remind every (days)</Label>
            <Input
              id="overdue_reminder_every_days"
              name="overdue_reminder_every_days"
              type="number"
              min={1}
              max={90}
              defaultValue={settings.overdue_reminder_every_days}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Projects after payment</h2>
        {check(
          "auto_project_on_payment",
          "Create projects automatically when an invoice marked \"create project when paid\" is paid",
          "Invoices made from a quote with no project get this ticked automatically."
        )}
        <div className="grid grid-cols-1 max-w-lg gap-4 tablet:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="auto_project_trigger">Create the project after</Label>
            <select id="auto_project_trigger" name="auto_project_trigger" className={selectClass} defaultValue={settings.auto_project_trigger}>
              <option value="first_payment">The first payment (deposit)</option>
              <option value="paid_in_full">Paid in full</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="auto_project_template_id">Default template</Label>
            <select
              id="auto_project_template_id"
              name="auto_project_template_id"
              className={selectClass}
              defaultValue={settings.auto_project_template_id ?? ""}
            >
              <option value="">None (empty project)</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Renewal alerts</h2>
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="expiry_alert_days">Alert me this many days before</Label>
          <Input id="expiry_alert_days" name="expiry_alert_days" defaultValue={settings.expiry_alert_days.join(", ")} />
          <p className="text-xs text-neutral-500">Comma-separated, e.g. 30, 14, 7, 1</p>
        </div>
      </section>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <SubmitButton pendingText="Saving…">Save automation settings</SubmitButton>
    </form>
  );
}

export function RunNowButton() {
  const [state, action] = useFormState(runNow, {});
  const s = state.summary;
  return (
    <div className="space-y-3">
      <form action={action}>
        <SubmitButton size="sm" pendingText="Running…">
          Run daily automation now
        </SubmitButton>
      </form>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {s && (
        <div className="rounded-lg bg-neutral-50 p-3 text-sm">
          <p>Recurring invoices created: {s.recurringCreated.length ? s.recurringCreated.join(", ") : "none"}</p>
          <p>Reminders sent: {s.remindersSent.length ? s.remindersSent.join(", ") : "none"}</p>
          <p>Renewal alerts: {s.renewalAlerts.length ? s.renewalAlerts.join(", ") : "none"}</p>
          <p>Morning summary: {s.digestSent ? "sent" : "nothing to send"}</p>
          {s.errors.length > 0 && <p className="text-red-600">Problems: {s.errors.join("; ")}</p>}
        </div>
      )}
    </div>
  );
}

export function TestEmailButton() {
  const [state, action] = useFormState(sendTestEmail, {});
  return (
    <form action={action} className="space-y-2">
      <SubmitButton size="sm" variant="outline" pendingText="Sending…">
        Send test email
      </SubmitButton>
      {state.ok && <p className="text-sm text-neutral-600">{state.ok}</p>}
    </form>
  );
}
