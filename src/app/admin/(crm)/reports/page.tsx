import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { MoneyBarChart } from "@/components/admin/money-bar-chart";
import { formatMoney } from "@/lib/crm/types";
import { todayISO } from "@/lib/billing/types";
import { monthlyValue } from "@/lib/billing/recurring";

type PaymentRow = {
  amount: number;
  paid_on: string;
  billing_docs: {
    contact_id: string;
    project_id: string | null;
    contacts: { name: string } | null;
    projects: { name: string } | null;
  } | null;
};
type ExpenseRow = {
  amount: number;
  spent_on: string;
  project_id: string | null;
  contact_id: string | null;
  projects: { name: string } | null;
  contacts: { name: string } | null;
};

function lastTwelveMonths() {
  const today = todayISO();
  const [y, m] = today.split("-").map(Number);
  const months: { key: string; label: string }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    months.push({
      key: d.toISOString().slice(0, 7),
      label: new Intl.DateTimeFormat("en-ZA", { month: "short", timeZone: "UTC" }).format(d),
    });
  }
  return months;
}

export default async function ReportsPage() {
  const supabase = createClient();
  const months = lastTwelveMonths();
  const since = `${months[0].key}-01`;
  const today = todayISO();

  const [paymentsRes, expensesRes, openRes, recurringRes, leadsRes, servicesRes] = await Promise.all([
    supabase
      .from("payments")
      .select("amount, paid_on, billing_docs(contact_id, project_id, contacts(name), projects(name))")
      .order("paid_on"),
    supabase.from("expenses").select("amount, spent_on, project_id, contact_id, projects(name), contacts(name)"),
    supabase
      .from("billing_docs")
      .select("balance, due_date")
      .eq("kind", "invoice")
      .in("status", ["sent", "partially_paid"]),
    supabase.from("recurring_invoices").select("items, vat_rate, discount, frequency").eq("active", true),
    supabase.from("contacts").select("kind, status, estimated_value, created_at"),
    supabase.from("services").select("cost, price").eq("active", true),
  ]);

  const payments = (paymentsRes.data ?? []) as unknown as PaymentRow[];
  const expenses = (expensesRes.data ?? []) as unknown as ExpenseRow[];

  // Monthly cash in vs out (last 12 months)
  const byMonth = new Map(months.map((m) => [m.key, { in: 0, out: 0 }]));
  for (const p of payments) {
    const bucket = byMonth.get(p.paid_on.slice(0, 7));
    if (bucket) bucket.in += Number(p.amount);
  }
  for (const e of expenses) {
    const bucket = byMonth.get(e.spent_on.slice(0, 7));
    if (bucket) bucket.out += Number(e.amount);
  }
  const chartData = months.map((m) => ({ label: m.label, values: [byMonth.get(m.key)!.in, byMonth.get(m.key)!.out] }));

  const in12 = payments.filter((p) => p.paid_on >= since).reduce((s, p) => s + Number(p.amount), 0);
  const out12 = expenses.filter((e) => e.spent_on >= since).reduce((s, e) => s + Number(e.amount), 0);
  const thisMonth = byMonth.get(today.slice(0, 7))!;

  // Recurring revenue
  const mrr = ((recurringRes.data ?? []) as Parameters<typeof monthlyValue>[0][]).reduce((s, r) => s + monthlyValue(r), 0);
  const services = servicesRes.data ?? [];
  const renewalMargin = services.reduce((s, sv) => s + (Number(sv.price) || 0) - (Number(sv.cost) || 0), 0);

  // Money owed, grouped by how late it is
  const buckets = [
    { label: "Not due yet", amount: 0 },
    { label: "1–30 days late", amount: 0 },
    { label: "31–60 days late", amount: 0 },
    { label: "61–90 days late", amount: 0 },
    { label: "Over 90 days late", amount: 0 },
  ];
  for (const inv of openRes.data ?? []) {
    const late = inv.due_date
      ? Math.round((new Date(`${today}T00:00:00Z`).getTime() - new Date(`${inv.due_date}T00:00:00Z`).getTime()) / 86_400_000)
      : 0;
    const i = late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4;
    buckets[i].amount += Number(inv.balance);
  }
  const owedTotal = buckets.reduce((s, b) => s + b.amount, 0);

  // Profit by client and by project (all time: payments received minus expenses)
  type Tally = { name: string; revenue: number; cost: number };
  const clients = new Map<string, Tally>();
  const projects = new Map<string, Tally>();
  const add = (map: Map<string, Tally>, id: string, name: string, revenue: number, cost: number) => {
    const t = map.get(id) ?? { name, revenue: 0, cost: 0 };
    t.revenue += revenue;
    t.cost += cost;
    map.set(id, t);
  };
  for (const p of payments) {
    const d = p.billing_docs;
    if (!d) continue;
    add(clients, d.contact_id, d.contacts?.name ?? "Unknown", Number(p.amount), 0);
    if (d.project_id) add(projects, d.project_id, d.projects?.name ?? "Project", Number(p.amount), 0);
  }
  for (const e of expenses) {
    if (e.contact_id) add(clients, e.contact_id, e.contacts?.name ?? "Unknown", 0, Number(e.amount));
    if (e.project_id) add(projects, e.project_id, e.projects?.name ?? "Project", 0, Number(e.amount));
  }
  const topClients = Array.from(clients.entries())
    .sort((a, b) => b[1].revenue - b[1].cost - (a[1].revenue - a[1].cost))
    .slice(0, 10);
  const topProjects = Array.from(projects.entries())
    .sort((a, b) => b[1].revenue - b[1].cost - (a[1].revenue - a[1].cost))
    .slice(0, 10);

  // Sales: leads in the last 12 months
  const leads = (leadsRes.data ?? []).filter((c) => c.created_at >= since);
  const won = leads.filter((c) => c.status === "won" || c.kind === "client").length;
  const lost = leads.filter((c) => c.status === "lost").length;
  const winRate = won + lost > 0 ? Math.round((won / (won + lost)) * 100) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-neutral-500">
          Cash basis: income is payments received, costs are recorded expenses. Developer time comes in Phase 4.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 lg:grid-cols-4">
        <Stat label="Received (last 12 months)" value={formatMoney(in12)} />
        <Stat label="Expenses (last 12 months)" value={formatMoney(out12)} />
        <Stat label="Profit (last 12 months)" value={formatMoney(in12 - out12)} tone={in12 - out12 < 0 ? "bad" : "good"} />
        <Stat label="Recurring revenue" value={`${formatMoney(mrr)}/mo`} sub={`${formatMoney(mrr * 12)} a year`} />
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-medium">Money in vs out, by month</h2>
          <p className="text-sm text-neutral-500">
            This month: {formatMoney(thisMonth.in)} in · {formatMoney(thisMonth.out)} out
          </p>
        </div>
        <MoneyBarChart data={chartData} series={["Received", "Expenses"]} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
          <h2 className="font-medium">Money owed to you</h2>
          <p className="text-sm text-neutral-500">{formatMoney(owedTotal)} across unpaid invoices</p>
          <ul className="mt-4 space-y-3 text-sm">
            {buckets.map((b, i) => (
              <li key={b.label}>
                <div className="flex justify-between">
                  <span className={i >= 3 && b.amount > 0 ? "font-medium text-red-700" : ""}>{b.label}</span>
                  <span className="tabular-nums">{formatMoney(b.amount)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${owedTotal ? (b.amount / owedTotal) * 100 : 0}%`, background: "#2a78d6" }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <Link href="/admin/billing?kind=invoice&filter=overdue" className="mt-4 inline-block text-sm underline">
            See overdue invoices
          </Link>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
          <h2 className="font-medium">Sales & renewals</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-neutral-500">New leads (12 months)</dt>
              <dd className="text-xl font-semibold tabular-nums">{leads.length}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Win rate</dt>
              <dd className="text-xl font-semibold tabular-nums">{winRate === null ? "—" : `${winRate}%`}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Domains & services tracked</dt>
              <dd className="text-xl font-semibold tabular-nums">{services.length}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Yearly renewal margin</dt>
              <dd className="text-xl font-semibold tabular-nums">{formatMoney(renewalMargin)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ProfitTable title="Most profitable clients" rows={topClients} hrefBase="/admin/contacts" />
        <ProfitTable title="Most profitable projects" rows={topProjects} hrefBase="/admin/projects" />
      </div>
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone === "bad" ? "text-red-600" : tone === "good" ? "text-emerald-700" : ""}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-neutral-500">{sub}</p>}
    </div>
  );
}

function ProfitTable({
  title,
  rows,
  hrefBase,
}: {
  title: string;
  rows: [string, { name: string; revenue: number; cost: number }][];
  hrefBase: string;
}) {
  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-neutral-500">
          <tr>
            <th className="py-1 font-medium">Name</th>
            <th className="hidden py-1 pl-3 text-right font-medium tablet:table-cell">Received</th>
            <th className="hidden py-1 pl-3 text-right font-medium tablet:table-cell">Costs</th>
            <th className="py-1 pl-3 text-right font-medium">Profit</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {rows.map(([id, t]) => (
            <tr key={id}>
              <td className="py-1.5">
                <Link href={`${hrefBase}/${id}`} className="hover:underline">
                  {t.name}
                </Link>
                <span className="block text-xs text-neutral-500 tablet:hidden">
                  {formatMoney(t.revenue)} received · {formatMoney(t.cost)} costs
                </span>
              </td>
              <td className="hidden py-1.5 pl-3 text-right tabular-nums tablet:table-cell">{formatMoney(t.revenue)}</td>
              <td className="hidden py-1.5 pl-3 text-right tabular-nums tablet:table-cell">{formatMoney(t.cost)}</td>
              <td className={`py-1.5 pl-3 text-right font-medium tabular-nums ${t.revenue - t.cost < 0 ? "text-red-600" : ""}`}>
                {formatMoney(t.revenue - t.cost)}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-3 text-neutral-500">
                No payments recorded yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      </div>
    </section>
  );
}
