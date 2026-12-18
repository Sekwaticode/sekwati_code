import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/admin/submit-button";
import { DeleteButton } from "@/components/admin/delete-button";
import { selectClass } from "@/components/admin/styles";
import { Pill } from "@/components/shared/badges";
import { ActionForm } from "@/components/shared/action-form";
import { BillingDocView } from "@/components/shared/billing-doc-view";
import { formatMoney } from "@/lib/crm/types";
import { formatDay } from "@/lib/portal/types";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  STATUS_LABELS,
  isExpired,
  isOverdue,
  todayISO,
  type BillingDoc,
  type BusinessSettings,
  type LineItem,
  type Payment,
} from "@/lib/billing/types";
import { convertQuoteToInvoice, deleteDoc, deletePayment, recordPayment, setDocStatus } from "../actions";

export default async function BillingDocPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [{ data }, { data: settings }] = await Promise.all([
    supabase
      .from("billing_docs")
      .select("*, line_items(*), contacts(id, name), projects(id, name)")
      .eq("id", params.id)
      .maybeSingle(),
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  if (!data) notFound();
  const doc = data as BillingDoc & {
    line_items: LineItem[];
    contacts: { id: string; name: string } | null;
    projects: { id: string; name: string } | null;
  };
  const isQuote = doc.kind === "quote";

  const [{ data: paymentData }, { data: related }] = await Promise.all([
    isQuote
      ? Promise.resolve({ data: [] })
      : supabase.from("payments").select("*").eq("invoice_id", doc.id).order("paid_on", { ascending: false }),
    isQuote
      ? supabase.from("billing_docs").select("id, number").eq("source_quote_id", doc.id).maybeSingle()
      : doc.source_quote_id
        ? supabase.from("billing_docs").select("id, number").eq("id", doc.source_quote_id).maybeSingle()
        : Promise.resolve({ data: null }),
  ]);
  const payments = (paymentData ?? []) as Payment[];
  const linked = related as { id: string; number: string } | null;

  const statusButton = (status: string, text: string, variant: "default" | "outline" = "outline") => (
    <form action={setDocStatus.bind(null, doc.id, status)}>
      <Button type="submit" size="sm" variant={variant}>
        {text}
      </Button>
    </form>
  );

  return (
    <div className="space-y-6">
      <Link href={`/admin/billing?kind=${doc.kind}`} className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All {isQuote ? "quotes" : "invoices"}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-mono text-2xl font-semibold">{doc.number}</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {doc.contacts && (
              <Link href={`/admin/contacts/${doc.contacts.id}`} className="hover:underline">
                {doc.contacts.name}
              </Link>
            )}
            {doc.projects && (
              <>
                {" · "}
                <Link href={`/admin/projects/${doc.projects.id}`} className="hover:underline">
                  {doc.projects.name}
                </Link>
              </>
            )}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Pill value={doc.status} labels={STATUS_LABELS} />
            {isOverdue(doc) && <Pill value="urgent" labels={{ urgent: "Overdue" }} />}
            {isExpired(doc) && <Pill value="closed" labels={{ closed: "Expired" }} />}
            {linked && (
              <Link href={`/admin/billing/${linked.id}`} className="text-neutral-600 underline">
                {isQuote ? `Invoiced as ${linked.number}` : `From quote ${linked.number}`}
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`/billing/${doc.id}/print`} target="_blank" rel="noopener noreferrer">
              Print / PDF
            </a>
          </Button>
          {doc.status === "draft" && (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/admin/billing/${doc.id}/edit`}>Edit</Link>
              </Button>
              {statusButton("sent", "Mark as sent", "default")}
              <DeleteButton
                action={deleteDoc.bind(null, doc.id)}
                name={doc.number}
                message={`Delete draft ${doc.number}? (The number won't be reused.)`}
              />
            </>
          )}
          {isQuote && doc.status === "sent" && (
            <>
              {statusButton("accepted", "Client accepted")}
              {statusButton("declined", "Client declined")}
              {statusButton("draft", "Back to draft")}
            </>
          )}
          {isQuote && (doc.status === "accepted" || doc.status === "declined") && statusButton("sent", "Reopen")}
          {isQuote && (doc.status === "sent" || doc.status === "accepted") && !linked && (
            <form action={convertQuoteToInvoice.bind(null, doc.id)}>
              <Button type="submit" size="sm">
                Create invoice from quote
              </Button>
            </form>
          )}
          {!isQuote && doc.status === "sent" && payments.length === 0 && statusButton("draft", "Back to draft")}
          {!isQuote && (doc.status === "sent" || doc.status === "partially_paid") && (
            <DeleteButton
              action={setDocStatus.bind(null, doc.id, "void")}
              name={doc.number}
              label="Void"
              message={`Void invoice ${doc.number}? It stays on record but no longer counts as owed.`}
            />
          )}
        </div>
      </div>

      {!isQuote && !doc.projects && (doc as { create_project_on_payment?: boolean }).create_project_on_payment && (
        <p className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900">
          A project will be created automatically when this invoice is paid (see Automation for the rule).
        </p>
      )}

      {doc.status !== "draft" && (
        <p className="text-xs text-neutral-500">
          {isQuote ? "Sent quotes" : "Sent invoices"} are visible to the client in their portal (if they have a login).
        </p>
      )}

      {!isQuote && doc.status !== "draft" && doc.status !== "void" && (
        <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-medium">Payments</h2>
            <p className="text-sm">
              Paid <span className="font-medium tabular-nums">{formatMoney(Number(doc.amount_paid))}</span> of{" "}
              <span className="tabular-nums">{formatMoney(Number(doc.total))}</span> · Balance{" "}
              <span className={`font-semibold tabular-nums ${Number(doc.balance) > 0 ? "text-red-700" : "text-emerald-700"}`}>
                {formatMoney(Number(doc.balance))}
              </span>
            </p>
          </div>

          {payments.length > 0 && (
            <ul className="mt-3 divide-y divide-neutral-100">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div>
                    <span className="font-medium tabular-nums">{formatMoney(Number(p.amount))}</span>
                    <span className="text-neutral-500">
                      {" "}
                      · {PAYMENT_METHOD_LABELS[p.method]} · {formatDay(p.paid_on)}
                      {p.reference ? ` · Ref ${p.reference}` : ""}
                    </span>
                    {p.note && <p className="text-xs text-neutral-500">{p.note}</p>}
                  </div>
                  <form action={deletePayment.bind(null, doc.id, p.id)}>
                    <button
                      type="submit"
                      className="rounded p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete payment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          {Number(doc.balance) > 0 && (
            <ActionForm
              action={recordPayment.bind(null, doc.id)}
              resetOnSuccess
              className="mt-4 rounded-lg bg-neutral-50 p-4"
            >
              <p className="text-sm font-medium">Record a payment</p>
              <div className="mt-3 grid grid-cols-1 gap-3 tablet:grid-cols-4">
                <Input
                  name="amount"
                  inputMode="decimal"
                  required
                  defaultValue={Number(doc.balance).toFixed(2)}
                  aria-label="Amount"
                  className="bg-white"
                />
                <Input name="paid_on" type="date" defaultValue={todayISO()} aria-label="Date paid" className="bg-white" />
                <select name="method" defaultValue="eft" className={`${selectClass} bg-white`} aria-label="Method">
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
                <Input name="reference" placeholder="Reference" className="bg-white" />
              </div>
              <div className="mt-3">
                <SubmitButton size="sm" pendingText="Saving…">
                  Record payment
                </SubmitButton>
              </div>
            </ActionForm>
          )}
        </section>
      )}

      <div className="overflow-x-auto rounded-xl border border-neutral-200">
        <BillingDocView doc={doc} items={doc.line_items} settings={settings as BusinessSettings | null} />
      </div>
    </div>
  );
}
