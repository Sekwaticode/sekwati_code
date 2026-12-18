import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/admin/delete-button";
import { RecurringForm, type RecurringDefaults } from "@/components/admin/recurring-form";
import { Pill } from "@/components/shared/badges";
import { formatMoney } from "@/lib/crm/types";
import { formatDay } from "@/lib/portal/types";
import { STATUS_LABELS } from "@/lib/billing/types";
import { deleteRecurring, generateNow, updateRecurring } from "../actions";

export default async function RecurringDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase
    .from("recurring_invoices")
    .select("*, contacts(id, name)")
    .eq("id", params.id)
    .maybeSingle();
  if (!data) notFound();
  const r = data as RecurringDefaults & { id: string; contacts: { id: string; name: string } | null };

  const { data: invoices } = await supabase
    .from("billing_docs")
    .select("id, number, status, total, issue_date")
    .eq("recurring_id", r.id)
    .order("issue_date", { ascending: false })
    .limit(24);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/admin/recurring" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All recurring invoices
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{r.title}</h1>
          {r.contacts && (
            <Link href={`/admin/contacts/${r.contacts.id}`} className="text-neutral-500 hover:underline">
              {r.contacts.name}
            </Link>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={generateNow.bind(null, r.id)}>
            <Button type="submit" variant="outline" size="sm">
              Create an invoice now
            </Button>
          </form>
          <DeleteButton
            action={deleteRecurring.bind(null, r.id)}
            name={r.title}
            message={`Delete "${r.title}"? Invoices already created are kept.`}
          />
        </div>
      </div>

      <RecurringForm action={updateRecurring.bind(null, r.id)} defaults={r} submitText="Save changes" />

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="font-medium">Invoices created</h2>
        <ul className="mt-3 divide-y divide-neutral-100">
          {(invoices ?? []).map((inv) => (
            <li key={inv.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <Link href={`/admin/billing/${inv.id}`} className="font-mono hover:underline">
                {inv.number}
              </Link>
              <span className="flex items-center gap-3">
                <span className="text-neutral-500">{formatDay(inv.issue_date)}</span>
                <span className="tabular-nums">{formatMoney(Number(inv.total))}</span>
                <Pill value={inv.status} labels={STATUS_LABELS} />
              </span>
            </li>
          ))}
          {(invoices ?? []).length === 0 && <li className="py-2 text-sm text-neutral-500">None yet.</li>}
        </ul>
      </section>
    </div>
  );
}
