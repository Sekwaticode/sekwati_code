"use client";

import { useEffect, useRef } from "react";
import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "./submit-button";
import { selectClass } from "./styles";

type State = { error?: string; ok?: string };

export type ServiceDefaults = {
  name: string;
  type: string;
  provider: string | null;
  renews_on: string;
  contact_id: string | null;
  cost: number | null;
  price: number | null;
  auto_renew: boolean;
  notify_client: boolean;
  notes: string | null;
};

const TYPES: [string, string][] = [
  ["domain", "Domain"],
  ["hosting", "Hosting"],
  ["ssl", "SSL certificate"],
  ["email", "Email"],
  ["maintenance", "Maintenance plan"],
  ["software", "Software / licence"],
  ["other", "Other"],
];

export function ServiceForm({
  action,
  contacts,
  defaults,
  submitText,
  resetOnSuccess = false,
}: {
  action: (prev: State, fd: FormData) => Promise<State>;
  contacts: { id: string; name: string }[];
  defaults?: ServiceDefaults;
  submitText: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useFormState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    if (resetOnSuccess && submitted.current && !state.error) ref.current?.reset();
    submitted.current = false;
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={(fd) => {
        submitted.current = true;
        formAction(fd);
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-3">
        <div className="space-y-1.5 tablet:col-span-2">
          <Label htmlFor="name">Domain / service *</Label>
          <Input id="name" name="name" required defaultValue={defaults?.name} placeholder="e.g. clientname.co.za" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="type">Type</Label>
          <select id="type" name="type" className={selectClass} defaultValue={defaults?.type ?? "domain"}>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="renews_on">Renews on *</Label>
          <Input id="renews_on" name="renews_on" type="date" required defaultValue={defaults?.renews_on} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="provider">Provider</Label>
          <Input id="provider" name="provider" defaultValue={defaults?.provider ?? ""} placeholder="e.g. Domains.co.za, Afrihost" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact_id">Client</Label>
          <select id="contact_id" name="contact_id" className={selectClass} defaultValue={defaults?.contact_id ?? ""}>
            <option value="">— (your own)</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cost">Your cost (R/yr)</Label>
          <Input id="cost" name="cost" inputMode="decimal" defaultValue={defaults?.cost ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price">Client price (R/yr)</Label>
          <Input id="price" name="price" inputMode="decimal" defaultValue={defaults?.price ?? ""} />
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="auto_renew" defaultChecked={defaults?.auto_renew} className="h-4 w-4" />
          Auto-renews at the provider
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="notify_client" defaultChecked={defaults?.notify_client} className="h-4 w-4" />
          Also email the client before renewal
        </label>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" rows={2} defaultValue={defaults?.notes ?? ""} placeholder="Login hints, DNS notes…" />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <SubmitButton size="sm" pendingText="Saving…">
        {submitText}
      </SubmitButton>
    </form>
  );
}
