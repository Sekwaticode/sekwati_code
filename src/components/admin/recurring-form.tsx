"use client";

import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "./submit-button";
import { selectClass } from "./styles";
import { LineItemsEditor, type ItemInput } from "./line-items-editor";
import { ClientPicker, type ContactOption } from "./billing-form";

type State = { error?: string; ok?: string };

export type RecurringDefaults = {
  title: string;
  frequency: string;
  next_run_date: string;
  end_date: string | null;
  auto_send: boolean;
  active: boolean;
  bill_to: string | null;
  vat_rate: number;
  discount: number;
  notes: string | null;
  items: ItemInput[];
  contact_id?: string;
  project_id?: string | null;
};

export function RecurringForm({
  action,
  defaults,
  contacts,
  projects,
  submitText,
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  defaults: RecurringDefaults;
  contacts?: ContactOption[];
  projects?: { id: string; name: string; contact_id: string }[];
  submitText: string;
}) {
  const [state, formAction] = useFormState(action, {});

  return (
    <form action={formAction} className="space-y-6">
      <section className="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6 tablet:grid-cols-2">
        <div className="space-y-1.5 tablet:col-span-2">
          <Label htmlFor="title">Name *</Label>
          <Input id="title" name="title" required maxLength={200} defaultValue={defaults.title} placeholder="e.g. Monthly hosting & maintenance" />
        </div>
        <ClientPicker
          contacts={contacts}
          projects={projects}
          defaultContactId={defaults.contact_id}
          defaultProjectId={defaults.project_id}
          defaultBillTo={defaults.bill_to ?? undefined}
        />
        <div className="space-y-1.5">
          <Label htmlFor="frequency">How often</Label>
          <select id="frequency" name="frequency" className={selectClass} defaultValue={defaults.frequency}>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Every 3 months</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="next_run_date">Next invoice on *</Label>
          <Input id="next_run_date" name="next_run_date" type="date" required defaultValue={defaults.next_run_date} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end_date">Stop after (optional)</Label>
          <Input id="end_date" name="end_date" type="date" defaultValue={defaults.end_date ?? ""} />
        </div>
        <div className="space-y-2 tablet:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="auto_send" defaultChecked={defaults.auto_send} className="h-4 w-4" />
            Send automatically (marks as sent and emails the client). Otherwise invoices are created as drafts for you to
            check.
          </label>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="active">Status</Label>
          <select id="active" name="active" className={selectClass} defaultValue={defaults.active ? "on" : "off"}>
            <option value="on">Active</option>
            <option value="off">Paused</option>
          </select>
        </div>
      </section>

      <LineItemsEditor initialItems={defaults.items} initialVat={defaults.vat_rate} initialDiscount={defaults.discount} />

      <section className="space-y-1.5 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <Label htmlFor="notes">Notes (shown on each invoice)</Label>
        <Textarea id="notes" name="notes" rows={3} defaultValue={defaults.notes ?? ""} />
      </section>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <SubmitButton pendingText="Saving…">{submitText}</SubmitButton>
    </form>
  );
}
