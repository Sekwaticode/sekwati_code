import { getClientProfile } from "@/lib/auth";
import { Pill } from "@/components/shared/badges";
import { formatMoney } from "@/lib/crm/types";
import { formatDay } from "@/lib/portal/types";
import { isOverdue, type BillingDoc } from "@/lib/billing/types";

const CLIENT_LABELS: Record<string, string> = {
  sent: "Awaiting payment",
  partially_paid: "Part paid",
};

export default async function PortalBillingPage() {
  const { supabase, profile } = await getClientProfile();
  if (!profile) return null;

  const { data } = await supabase
    .from("billing_docs")
    .select("id, kind, number, status, issue_date, due_date, total, balance")
    .order("issue_date", { ascending: false });
  const docs = (data ?? []) as Pick<BillingDoc, "id" | "kind" | "number" | "status" | "issue_date" | "due_date" | "total" | "balance">[];

  const invoices = docs.filter((d) => d.kind === "invoice" && d.status !== "void");
  const quotes = docs.filter((d) => d.kind === "quote");
  const owed = invoices
    .filter((d) => d.status === "sent" || d.status === "partially_paid")
    .reduce((s, d) => s + Number(d.balance), 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Billing</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {owed > 0 ? (
            <>
              Balance due: <span className="font-semibold tabular-nums">{formatMoney(owed)}</span>. Banking details are on
              each invoice.
            </>
          ) : (
            "You're all paid up. Thank you!"
          )}
        </p>
      </div>

      <DocTable title="Invoices" docs={invoices} showBalance />
      {quotes.length > 0 && <DocTable title="Quotes" docs={quotes} />}
    </div>
  );
}

function DocTable({
  title,
  docs,
  showBalance = false,
}: {
  title: string;
  docs: Pick<BillingDoc, "id" | "kind" | "number" | "status" | "issue_date" | "due_date" | "total" | "balance">[];
  showBalance?: boolean;
}) {
  return (
    <section>
      <h2 className="mb-3 font-medium">{title}</h2>
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Number</th>
              <th className="px-4 py-3 font-medium hidden sm:table-cell">Date</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              {showBalance && <th className="px-4 py-3 font-medium text-right">Balance</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {docs.map((d) => (
              <tr key={d.id} className="hover:bg-neutral-50">
                <td className="px-4 py-3">
                  <a
                    href={`/billing/${d.id}/print`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono font-medium text-indigo-700 hover:underline"
                  >
                    {d.number}
                  </a>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-neutral-600">{formatDay(d.issue_date)}</td>
                <td className="px-4 py-3">
                  <span className="flex flex-wrap gap-1">
                    <Pill value={d.status} labels={d.kind === "quote" ? { sent: "Open" } : CLIENT_LABELS} />
                    {isOverdue(d) && <Pill value="urgent" labels={{ urgent: "Overdue" }} />}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(Number(d.total))}</td>
                {showBalance && <td className="px-4 py-3 text-right tabular-nums">{formatMoney(Number(d.balance))}</td>}
              </tr>
            ))}
            {docs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-neutral-500">
                  Nothing yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
