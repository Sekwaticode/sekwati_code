import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/shared/badges";
import { formatMoney } from "@/lib/crm/types";
import { formatDay } from "@/lib/portal/types";
import { STATUS_LABELS, isExpired, isOverdue, todayISO, type BillingDoc } from "@/lib/billing/types";

type Row = BillingDoc & { contacts: { id: string; name: string; company: string | null } | null };

export default async function BillingPage({ searchParams }: { searchParams: { kind?: string; filter?: string } }) {
  const kind = searchParams.kind === "quote" ? "quote" : "invoice";
  const filter = searchParams.filter;
  const supabase = createClient();

  const monthStart = todayISO().slice(0, 8) + "01";
  const [{ data: docData, error }, { data: openInvoices }, { data: monthPayments }] = await Promise.all([
    supabase
      .from("billing_docs")
      .select("*, contacts(id, name, company)")
      .eq("kind", kind)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("billing_docs")
      .select("contact_id, balance, due_date, status, kind, contacts(name, company)")
      .eq("kind", "invoice")
      .in("status", ["sent", "partially_paid"]),
    supabase.from("payments").select("amount").gte("paid_on", monthStart),
  ]);

  let docs = (docData ?? []) as unknown as Row[];
  if (filter === "outstanding") docs = docs.filter((d) => d.status === "sent" || d.status === "partially_paid");
  if (filter === "overdue") docs = docs.filter(isOverdue);
  if (filter === "draft") docs = docs.filter((d) => d.status === "draft");
  if (filter === "open") docs = docs.filter((d) => d.status === "sent");

  type Open = Pick<BillingDoc, "contact_id" | "balance" | "due_date" | "status" | "kind"> & {
    contacts: { name: string; company: string | null } | null;
  };
  const open = (openInvoices ?? []) as unknown as Open[];
  const outstanding = open.reduce((s, d) => s + Number(d.balance), 0);
  const overdue = open.filter(isOverdue).reduce((s, d) => s + Number(d.balance), 0);
  const paidThisMonth = (monthPayments ?? []).reduce((s, p) => s + Number(p.amount), 0);

  // Outstanding balance per client
  const byClient = new Map<string, { name: string; company: string | null; balance: number; overdue: number }>();
  for (const d of open) {
    const entry = byClient.get(d.contact_id) ?? {
      name: d.contacts?.name ?? "Unknown",
      company: d.contacts?.company ?? null,
      balance: 0,
      overdue: 0,
    };
    entry.balance += Number(d.balance);
    if (isOverdue(d)) entry.overdue += Number(d.balance);
    byClient.set(d.contact_id, entry);
  }
  const balances = Array.from(byClient.entries()).sort((a, b) => b[1].balance - a[1].balance);

  const filters: [string | undefined, string][] =
    kind === "invoice"
      ? [[undefined, "All"], ["draft", "Drafts"], ["outstanding", "Outstanding"], ["overdue", "Overdue"]]
      : [[undefined, "All"], ["draft", "Drafts"], ["open", "Awaiting reply"]];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Billing</h1>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/billing/new?kind=quote">New quote</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/billing/new?kind=invoice">New invoice</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-3">
        <Stat label="Outstanding" value={formatMoney(outstanding)} href="/admin/billing?kind=invoice&filter=outstanding" />
        <Stat
          label="Overdue"
          value={formatMoney(overdue)}
          href="/admin/billing?kind=invoice&filter=overdue"
          tone={overdue > 0 ? "bad" : undefined}
        />
        <Stat label="Received this month" value={formatMoney(paidThisMonth)} tone="good" />
      </div>

      {balances.length > 0 && (
        <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
          <h2 className="font-medium">Balances by client</h2>
          <ul className="mt-3 divide-y divide-neutral-100">
            {balances.map(([id, b]) => (
              <li key={id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link href={`/admin/contacts/${id}`} className="hover:underline">
                  {b.name}
                  {b.company && <span className="text-neutral-500"> · {b.company}</span>}
                </Link>
                <span className="flex shrink-0 flex-col items-end gap-x-3 tabular-nums tablet:flex-row tablet:items-center">
                  {b.overdue > 0 && <span className="text-xs font-medium text-red-600">{formatMoney(b.overdue)} overdue</span>}
                  <span className="font-medium">{formatMoney(b.balance)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Tab href="/admin/billing?kind=invoice" active={kind === "invoice"}>
          Invoices
        </Tab>
        <Tab href="/admin/billing?kind=quote" active={kind === "quote"}>
          Quotes
        </Tab>
        <span className="mx-2 h-5 w-px bg-neutral-300" />
        {filters.map(([key, text]) => (
          <Link
            key={text}
            href={`/admin/billing?kind=${kind}${key ? `&filter=${key}` : ""}`}
            className={`rounded px-2 py-1 ${filter === key ? "font-medium text-neutral-900 underline" : "text-neutral-600 hover:text-neutral-900"}`}
          >
            {text}
          </Link>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">Could not load: {error.message}</p>}

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Number</th>
              <th className="px-4 py-3 font-medium hidden tablet:table-cell">Client</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">{kind === "quote" ? "Valid until" : "Due"}</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              {kind === "invoice" && <th className="px-4 py-3 font-medium text-right">Balance</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {docs.map((d) => {
              const late = isOverdue(d);
              const expired = isExpired(d);
              return (
                <tr key={d.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/billing/${d.id}`} className="font-mono font-medium hover:underline">
                      {d.number}
                    </Link>
                    <div className="text-xs text-neutral-500 tablet:hidden">{d.contacts?.name}</div>
                  </td>
                  <td className="px-4 py-3 hidden tablet:table-cell">{d.contacts?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1">
                      <Pill value={d.status} labels={STATUS_LABELS} />
                      {late && <Pill value="urgent" labels={{ urgent: "Overdue" }} />}
                      {expired && <Pill value="closed" labels={{ closed: "Expired" }} />}
                    </span>
                  </td>
                  <td className={`px-4 py-3 hidden md:table-cell ${late ? "text-red-600" : "text-neutral-600"}`}>
                    {formatDay(d.due_date)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(Number(d.total))}</td>
                  {kind === "invoice" && (
                    <td className="px-4 py-3 text-right tabular-nums">
                      {d.status === "void" ? "—" : formatMoney(Number(d.balance))}
                    </td>
                  )}
                </tr>
              );
            })}
            {docs.length === 0 && !error && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  Nothing here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value, href, tone }: { label: string; value: string; href?: string; tone?: "good" | "bad" }) {
  const body = (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <p className="text-sm text-neutral-500">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold tabular-nums ${
          tone === "bad" ? "text-red-600" : tone === "good" ? "text-emerald-700" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
  return href ? (
    <Link href={href} className="block hover:opacity-90">
      {body}
    </Link>
  ) : (
    body
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 ${
        active ? "bg-neutral-900 text-white" : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
      }`}
    >
      {children}
    </Link>
  );
}
