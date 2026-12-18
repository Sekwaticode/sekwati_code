"use client";

import { useFormState } from "react-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "./submit-button";
import { saveSettings, type SettingsState } from "@/app/admin/(crm)/settings/actions";
import type { BusinessSettings } from "@/lib/billing/types";

const ACCOUNT_TYPES = ["Entrepreneur Account", "Cheque / Current", "Savings", "Business Cheque", "Transmission"];

export function SettingsForm({ settings }: { settings: BusinessSettings }) {
  const [state, action] = useFormState<SettingsState, FormData>(saveSettings, {});
  const field = (name: keyof BusinessSettings, text: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{text}</Label>
      <Input id={name} name={name} defaultValue={(settings[name] as string | number | null) ?? ""} {...props} />
    </div>
  );

  return (
    <form action={action} className="space-y-6">
      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Business details</h2>
        <p className="text-sm text-neutral-500">Printed at the top of every quote and invoice.</p>
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
          {field("business_name", "Business name *", { required: true })}
          {field("website", "Website")}
          {field("email", "Email", { type: "email" })}
          {field("phone", "Phone")}
          {field("registration_number", "Company reg. no. (CIPC)", { placeholder: "e.g. 2026/942113/07" })}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="address">Address</Label>
          <Textarea id="address" name="address" rows={3} defaultValue={settings.address ?? ""} />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">VAT</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="vat_registered" defaultChecked={settings.vat_registered} className="h-4 w-4" />
          I&apos;m VAT registered (adds VAT to new quotes and invoices and shows &quot;Tax invoice&quot;)
        </label>
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
          {field("vat_number", "VAT number")}
          {field("vat_rate", "VAT rate (%)", { type: "number", step: "0.01", min: 0, max: 100 })}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Banking details</h2>
        <p className="text-sm text-neutral-500">Shown on invoices so clients know where to pay.</p>
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
          {field("bank_name", "Bank")}
          {field("bank_account_name", "Account holder")}
          <div className="space-y-1.5">
            <Label htmlFor="bank_account_type">Account type</Label>
            <select
              id="bank_account_type"
              name="bank_account_type"
              defaultValue={settings.bank_account_type ?? ""}
              className="flex h-10 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Not specified</option>
              {[
                ...ACCOUNT_TYPES,
                ...(settings.bank_account_type && !ACCOUNT_TYPES.includes(settings.bank_account_type) ? [settings.bank_account_type] : []),
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          {field("bank_account_number", "Account number")}
          {field("bank_branch_code", "Branch code")}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Defaults</h2>
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
          {field("payment_terms_days", "Invoice due after (days)", { type: "number", min: 0, max: 365 })}
          {field("quote_valid_days", "Quotes valid for (days)", { type: "number", min: 1, max: 365 })}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invoice_notes">Default notes on invoices</Label>
          <Textarea
            id="invoice_notes"
            name="invoice_notes"
            rows={3}
            placeholder="e.g. Please use the invoice number as your payment reference."
            defaultValue={settings.invoice_notes ?? ""}
          />
        </div>
      </section>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
    </form>
  );
}
