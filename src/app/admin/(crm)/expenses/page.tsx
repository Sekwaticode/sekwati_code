import Link from "next/link";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ExpenseForm } from "@/components/admin/expense-form";
import { formatMoney } from "@/lib/crm/types";
import { formatDay, humanize } from "@/lib/portal/types";
import { todayISO } from "@/lib/billing/types";
import { deleteExpense } from "./actions";

type Row = {
  id: string;
  description: string;
  category: string;
  amount: number;
  spent_on: string;
  project_id: string | null;
  projects: { name: string } | null;
};

export default async function ExpensesPage() {
  const supabase = createClient();
  const [{ data }, { data: projects }] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, description, category, amount, spent_on, project_id, projects(name)")
      .order("spent_on", { ascending: false })
      .limit(300),
    supabase.from("projects").select("id, name").order("name"),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const month = todayISO().slice(0, 7);
  const thisMonth = rows.filter((r) => r.spent_on.startsWith(month)).reduce((s, r) => s + Number(r.amount), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Expenses</h1>
        <p className="text-sm text-neutral-500">
          Costs you pay, so Reports can show real profit. This month: {formatMoney(thisMonth)}.
        </p>
      </div>
      <ExpenseForm projects={projects ?? []} />
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">Project</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-2 text-neutral-600">{formatDay(r.spent_on)}</td>
                <td className="px-4 py-2">
                  {r.description}
                  <span className="block text-xs text-neutral-500">{humanize(r.category)}</span>
                </td>
                <td className="px-4 py-2 hidden md:table-cell">
                  {r.project_id ? (
                    <Link href={`/admin/projects/${r.project_id}`} className="hover:underline">
                      {r.projects?.name}
                    </Link>
                  ) : (
                    <span className="text-neutral-400">General</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(Number(r.amount))}</td>
                <td className="px-2 py-2 text-right">
                  <form action={deleteExpense.bind(null, r.id)}>
                    <button
                      type="submit"
                      className="rounded p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Delete ${r.description}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                  No expenses recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
