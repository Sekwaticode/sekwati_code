import { formatMoney } from "@/lib/crm/types";
import { formatDay } from "@/lib/portal/types";
import type { BillingDoc, BusinessSettings, LineItem } from "@/lib/billing/types";

/** The quote/invoice itself, laid out like a paper document. Used on screen and for printing. */
export function BillingDocView({
  doc,
  items,
  settings,
}: {
  doc: BillingDoc;
  items: LineItem[];
  settings: BusinessSettings | null;
}) {
  const isInvoice = doc.kind === "invoice";
  const title = isInvoice ? (Number(doc.vat_rate) > 0 && settings?.vat_registered ? "Tax invoice" : "Invoice") : "Quotation";
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const hasBank = settings?.bank_account_number;

  return (
    <article className="billing-doc mx-auto max-w-[800px] break-words bg-white p-5 text-sm text-neutral-900 tablet:p-12">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-xl font-bold">{settings?.business_name ?? "Sekwaticode"}</p>
          <div className="mt-1 whitespace-pre-line text-xs leading-relaxed text-neutral-600">
            {[settings?.address, settings?.email, settings?.phone, settings?.website].filter(Boolean).join("\n")}
            {settings?.registration_number ? `\nReg no: ${settings.registration_number}` : ""}
            {settings?.vat_registered && settings.vat_number ? `\nVAT no: ${settings.vat_number}` : ""}
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-light uppercase tracking-wide text-neutral-700">{title}</p>
          <p className="mt-1 font-mono text-base font-semibold">{doc.number}</p>
          {doc.status === "void" && <p className="mt-1 font-semibold uppercase text-red-600">Void</p>}
          {doc.status === "paid" && <p className="mt-1 font-semibold uppercase text-emerald-700">Paid</p>}
        </div>
      </header>

      <section className="mt-8 grid grid-cols-1 gap-6 tablet:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{isInvoice ? "Bill to" : "Prepared for"}</p>
          <p className="mt-1 whitespace-pre-line leading-relaxed">{doc.bill_to || "—"}</p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 self-start tablet:justify-self-end">
          <dt className="text-neutral-500">Date</dt>
          <dd className="text-right">{formatDay(doc.issue_date)}</dd>
          {doc.due_date && (
            <>
              <dt className="text-neutral-500">{isInvoice ? "Due date" : "Valid until"}</dt>
              <dd className="text-right">{formatDay(doc.due_date)}</dd>
            </>
          )}
          {isInvoice && (
            <>
              <dt className="text-neutral-500">Reference</dt>
              <dd className="text-right font-mono">{doc.number}</dd>
            </>
          )}
        </dl>
      </section>

      <table className="mt-8 w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-neutral-800 text-xs uppercase tracking-wide text-neutral-600">
            <th className="py-2 pr-2 font-semibold">Description</th>
            <th className="hidden w-16 px-2 py-2 tablet:table-cell text-right font-semibold">Qty</th>
            <th className="hidden w-28 px-2 py-2 tablet:table-cell text-right font-semibold">Price</th>
            <th className="w-28 py-2 pl-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((it) => (
            <tr key={it.id} className="border-b border-neutral-200 align-top">
              <td className="whitespace-pre-line py-2 pr-2">
                {it.description}
                <span className="block text-xs text-neutral-500 tablet:hidden">
                  {Number(it.quantity)} × {formatMoney(Number(it.unit_price))}
                </span>
              </td>
              <td className="hidden px-2 py-2 text-right tabular-nums tablet:table-cell">{Number(it.quantity)}</td>
              <td className="hidden px-2 py-2 text-right tabular-nums tablet:table-cell">{formatMoney(Number(it.unit_price))}</td>
              <td className="py-2 pl-2 text-right tabular-nums">{formatMoney(Number(it.amount))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-4 ml-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1">
        <dt className="text-neutral-500">Subtotal</dt>
        <dd className="text-right tabular-nums">{formatMoney(Number(doc.subtotal))}</dd>
        {Number(doc.discount) > 0 && (
          <>
            <dt className="text-neutral-500">Discount</dt>
            <dd className="text-right tabular-nums">−{formatMoney(Number(doc.discount))}</dd>
          </>
        )}
        {Number(doc.vat_rate) > 0 && (
          <>
            <dt className="text-neutral-500">VAT ({Number(doc.vat_rate)}%)</dt>
            <dd className="text-right tabular-nums">{formatMoney(Number(doc.vat_amount))}</dd>
          </>
        )}
        <dt className="border-t border-neutral-800 pt-1 font-semibold">Total</dt>
        <dd className="border-t border-neutral-800 pt-1 text-right font-semibold tabular-nums">
          {formatMoney(Number(doc.total))}
        </dd>
        {isInvoice && Number(doc.amount_paid) > 0 && (
          <>
            <dt className="text-neutral-500">Paid</dt>
            <dd className="text-right tabular-nums">−{formatMoney(Number(doc.amount_paid))}</dd>
            <dt className="font-semibold">Balance due</dt>
            <dd className="text-right font-semibold tabular-nums">{formatMoney(Number(doc.balance))}</dd>
          </>
        )}
      </dl>

      {(doc.notes || (isInvoice && hasBank)) && (
        <section className="mt-10 grid grid-cols-1 gap-6 border-t border-neutral-200 pt-6 tablet:grid-cols-2">
          {isInvoice && hasBank && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Banking details</p>
              <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-xs leading-relaxed">
                {settings?.bank_name && (
                  <>
                    <dt className="text-neutral-500">Bank</dt>
                    <dd>{settings.bank_name}</dd>
                  </>
                )}
                {settings?.bank_account_name && (
                  <>
                    <dt className="text-neutral-500">Account</dt>
                    <dd>{settings.bank_account_name}</dd>
                  </>
                )}
                {settings?.bank_account_type && (
                  <>
                    <dt className="text-neutral-500">Type</dt>
                    <dd>{settings.bank_account_type}</dd>
                  </>
                )}
                <dt className="text-neutral-500">Number</dt>
                <dd className="font-mono">{settings?.bank_account_number}</dd>
                {settings?.bank_branch_code && (
                  <>
                    <dt className="text-neutral-500">Branch</dt>
                    <dd className="font-mono">{settings.bank_branch_code}</dd>
                  </>
                )}
                <dt className="text-neutral-500">Reference</dt>
                <dd className="font-mono">{doc.number}</dd>
              </dl>
            </div>
          )}
          {doc.notes && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Notes</p>
              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-neutral-700">{doc.notes}</p>
            </div>
          )}
        </section>
      )}
    </article>
  );
}
