"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "./submit-button";
import { selectClass } from "./styles";
import { LineItemsEditor } from "./line-items-editor";
import type { DocKind } from "@/lib/billing/types";

type State = { error?: string };
export type ContactOption = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
};

export type BillingFormDefaults = {
  contact_id?: string;
  project_id?: string;
  bill_to?: string;
  issue_date: string;
  due_date: string;
  vat_rate: number;
  discount: number;
  notes?: string;
  items: { description: string; quantity: number; unit_price: number }[];
  create_project_on_payment?: boolean;
  project_template_id?: string | null;
};

export function billToFor(c: ContactOption | undefined) {
  if (!c) return "";
  return [c.company, c.name, c.email, c.phone].filter(Boolean).join("\n");
}

/** Client + project pickers with a "Bill to" box that fills in from the chosen client. */
export function ClientPicker({
  contacts,
  projects,
  defaultContactId,
  defaultProjectId,
  defaultBillTo,
}: {
  contacts?: ContactOption[];
  projects?: { id: string; name: string; contact_id: string }[];
  defaultContactId?: string;
  defaultProjectId?: string | null;
  defaultBillTo?: string;
}) {
  const [contactId, setContactId] = useState(defaultContactId ?? "");
  const [billTo, setBillTo] = useState(defaultBillTo ?? billToFor(contacts?.find((c) => c.id === defaultContactId)));
  const clientProjects = (projects ?? []).filter((p) => p.contact_id === contactId);

  return (
    <>
      {contacts && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="contact_id">Client *</Label>
            <select
              id="contact_id"
              name="contact_id"
              required
              className={selectClass}
              value={contactId}
              onChange={(e) => {
                setContactId(e.target.value);
                setBillTo(billToFor(contacts.find((c) => c.id === e.target.value)));
              }}
            >
              <option value="" disabled>
                Choose a client…
              </option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.company ? ` · ${c.company}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project_id">Project (optional)</Label>
            <select
              id="project_id"
              name="project_id"
              key={contactId}
              className={selectClass}
              defaultValue={clientProjects.some((p) => p.id === defaultProjectId) ? defaultProjectId ?? "" : ""}
            >
              <option value="">—</option>
              {clientProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      <div className="space-y-1.5 tablet:row-span-2">
        <Label htmlFor="bill_to">Bill to</Label>
        <Textarea
          id="bill_to"
          name="bill_to"
          rows={5}
          value={billTo}
          onChange={(e) => setBillTo(e.target.value)}
          placeholder="Client name, company, address, VAT number"
        />
      </div>
    </>
  );
}

export function BillingForm({
  kind,
  action,
  contacts,
  projects,
  defaults,
  cancelHref,
  templates,
}: {
  kind: DocKind;
  action: (prev: State, formData: FormData) => Promise<State>;
  contacts?: ContactOption[];
  projects?: { id: string; name: string; contact_id: string }[];
  templates?: { id: string; name: string }[];
  defaults: BillingFormDefaults;
  cancelHref: string;
}) {
  const [state, formAction] = useFormState(action, {});

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="kind" value={kind} />

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6 tablet:grid-cols-2">
        <ClientPicker
          contacts={contacts}
          projects={projects}
          defaultContactId={defaults.contact_id}
          defaultProjectId={defaults.project_id}
          defaultBillTo={defaults.bill_to}
        />
        <div className="space-y-1.5">
          <Label htmlFor="issue_date">Date</Label>
          <Input id="issue_date" name="issue_date" type="date" defaultValue={defaults.issue_date} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="due_date">{kind === "quote" ? "Valid until" : "Payment due"}</Label>
          <Input id="due_date" name="due_date" type="date" defaultValue={defaults.due_date} />
        </div>
      </section>

      <LineItemsEditor initialItems={defaults.items} initialVat={defaults.vat_rate} initialDiscount={defaults.discount} />

      {kind === "invoice" && templates && (
        <section className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              name="create_project_on_payment"
              defaultChecked={defaults.create_project_on_payment}
              className="mt-0.5 h-4 w-4"
            />
            <span>
              Create a project automatically when this invoice is paid
              <span className="block text-xs text-neutral-500">
                Only if no project is linked. The rule (first payment or paid in full) is set under Automation.
              </span>
            </span>
          </label>
          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="project_template_id">Template for the new project</Label>
            <select
              id="project_template_id"
              name="project_template_id"
              className={selectClass}
              defaultValue={defaults.project_template_id ?? ""}
            >
              <option value="">Default from Automation settings</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      <section className="space-y-1.5 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <Label htmlFor="notes">Notes (shown on the {kind})</Label>
        <Textarea id="notes" name="notes" rows={3} defaultValue={defaults.notes ?? ""} />
      </section>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex gap-3">
        <SubmitButton pendingText="Saving…">Save draft</SubmitButton>
        <Button variant="outline" asChild>
          <Link href={cancelHref}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
