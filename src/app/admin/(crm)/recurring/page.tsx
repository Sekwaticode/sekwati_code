import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/shared/badges";
import { formatMoney } from "@/lib/crm/types";
import { formatDay } from "@/lib/portal/types";
import { monthlyValue, recurringTotal } from "@/lib/billing/recurring";

type Row = {
  id: string;
  title: string;
  frequency: string;
  next_run_date: string;
  active: boolean;
  auto_send: boolean;
  vat_rate: number;
  discount: number;
  items: { quantity: number; unit_price: number }[];
  contacts: { id: string; name: string } | null;
};

const FREQ: Record<string, string> = { monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly" };

export default async function RecurringPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("recurring_invoices")
    .select("id, title, frequency, next_run_date, active, auto_send, vat_rate, discount, items, contacts(id, name)")
    .order("next_run_date");
  const rows = (data ?? []) as unknown as Row[];
  const mrr = rows.filter((r) => r.active).reduce((s, r) => s + monthlyValue(r), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Recurring invoices</h1>
          <p className="text-sm text-neutral-500">
            Hosting, maintenance and retainers billed automatically. Recurring revenue:{" "}
            <span className="font-medium text-neutral-800">{formatMoney(mrr)} / month</span>.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/recurring/new">New recurring invoice</Link>
        </Button>
      </div>

      {error && <p className="text-sm text-red-600">Could not load: {error.message}</p>}

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium hidden tablet:table-cell">Client</th>
              <th className="px-4 py-3 font-medium hidden tablet:table-cell">Every</th>
              <th className="px-4 py-3 font-medium">Next</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-neutral-50">
                <td className="px-4 py-3">
                  <Link href={`/admin/recurring/${r.id}`} className="font-medium hover:underline">
                    {r.title}
                  </Link>
                  <div className="text-xs text-neutral-500 tablet:hidden">
                    {r.contacts?.name ?? "—"} · {FREQ[r.frequency]}
                  </div>
                  <div className="mt-1 flex gap-1">
                    {!r.active && <Pill value="closed" labels={{ closed: "Paused" }} />}
                    {r.active && !r.auto_send && <Pill value="draft" labels={{ draft: "Creates drafts" }} />}
                  </div>
                </td>
                <td className="px-4 py-3 hidden tablet:table-cell">{r.contacts?.name ?? "—"}</td>
                <td className="px-4 py-3 hidden tablet:table-cell">{FREQ[r.frequency]}</td>
                <td className="px-4 py-3">{r.active ? formatDay(r.next_run_date) : "—"}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(recurringTotal(r))}</td>
              </tr>
            ))}
            {rows.length === 0 && !error && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                  No recurring invoices yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
