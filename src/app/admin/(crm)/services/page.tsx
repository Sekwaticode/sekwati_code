import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/shared/badges";
import { ServiceForm } from "@/components/admin/service-form";
import { formatMoney } from "@/lib/crm/types";
import { formatDay, humanize } from "@/lib/portal/types";
import { todayISO } from "@/lib/billing/types";
import { createService, markRenewed } from "./actions";

type Row = {
  id: string;
  name: string;
  type: string;
  provider: string | null;
  renews_on: string;
  cost: number | null;
  price: number | null;
  auto_renew: boolean;
  contact_id: string | null;
  contacts: { id: string; name: string } | null;
};

function daysUntil(dateISO: string) {
  return Math.round((new Date(`${dateISO}T00:00:00Z`).getTime() - new Date(`${todayISO()}T00:00:00Z`).getTime()) / 86_400_000);
}

export default async function ServicesPage() {
  const supabase = createClient();
  const [{ data, error }, { data: contacts }] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, type, provider, renews_on, cost, price, auto_renew, contact_id, contacts(id, name)")
      .eq("active", true)
      .order("renews_on"),
    supabase.from("contacts").select("id, name").order("name"),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const yearlyRevenue = rows.reduce((s, r) => s + (Number(r.price) || 0), 0);
  const yearlyCost = rows.reduce((s, r) => s + (Number(r.cost) || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Domains & renewals</h1>
        <p className="text-sm text-neutral-500">
          You get an email 30, 14, 7 and 1 day before each renewal (change this under Automation). Yearly: charge{" "}
          {formatMoney(yearlyRevenue)}, cost {formatMoney(yearlyCost)}, margin {formatMoney(yearlyRevenue - yearlyCost)}.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">Could not load: {error.message}</p>}

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium hidden tablet:table-cell">Client</th>
              <th className="px-4 py-3 font-medium">Renews</th>
              <th className="px-4 py-3 font-medium text-right hidden md:table-cell">Cost / Price</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((r) => {
              const days = daysUntil(r.renews_on);
              const tone = days < 0 ? "urgent" : days <= 14 ? "high" : days <= 30 ? "review" : "pending";
              const label = days < 0 ? `Expired ${-days}d ago` : days === 0 ? "Today" : `In ${days} days`;
              const invoiceHref = r.contact_id
                ? `/admin/billing/new?kind=invoice&contact=${r.contact_id}&desc=${encodeURIComponent(
                    `${humanize(r.type)} renewal: ${r.name} (12 months)`
                  )}&price=${r.price ?? ""}`
                : null;
              return (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/services/${r.id}`} className="font-medium hover:underline max-md:break-all">
                      {r.name}
                    </Link>
                    <div className="text-xs text-neutral-500">
                      {humanize(r.type)}
                      {r.provider ? ` · ${r.provider}` : ""}
                      {r.auto_renew ? " · auto-renews" : ""}
                    </div>
                    <div className="text-xs text-neutral-500 tablet:hidden">{r.contacts?.name ?? "Own"}</div>
                  </td>
                  <td className="px-4 py-3 hidden tablet:table-cell">
                    {r.contacts ? (
                      <Link href={`/admin/contacts/${r.contacts.id}`} className="hover:underline">
                        {r.contacts.name}
                      </Link>
                    ) : (
                      <span className="text-neutral-400">Own</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div>{formatDay(r.renews_on)}</div>
                    <Pill value={tone} labels={{ [tone]: label }} />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums hidden md:table-cell">
                    {r.cost != null ? formatMoney(Number(r.cost)) : "—"} / {r.price != null ? formatMoney(Number(r.price)) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-end gap-2 tablet:flex-row tablet:justify-end">
                      {invoiceHref && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={invoiceHref}>Invoice</Link>
                        </Button>
                      )}
                      <form action={markRenewed.bind(null, r.id)}>
                        <Button type="submit" size="sm" variant="outline" title="Move the renewal date forward one year">
                          Renewed
                        </Button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && !error && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                  Nothing tracked yet. Add your clients&apos; domains and hosting below.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="mb-4 font-medium">Add domain or service</h2>
        <ServiceForm action={createService} contacts={contacts ?? []} submitText="Add" resetOnSuccess />
      </section>
    </div>
  );
}
