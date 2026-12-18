import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { OUTREACH_LISTS } from "@/lib/outreach-lists";
import { OutreachError } from "@/components/admin/outreach-error";

/** Choose a lead list; the leads themselves are on /admin/outreach/[list]. */
export default async function OutreachPage() {
  const supabase = createClient();
  const results = await Promise.all(
    OUTREACH_LISTS.map(({ listName }) =>
      supabase.from("outreach_leads").select("id, contacted_at").eq("list_name", listName)
    )
  );
  const error = results.find((r) => r.error)?.error;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tablet:text-2xl">WhatsApp outreach</h1>
        <p className="text-sm text-neutral-500">Choose a lead list to open.</p>
      </div>

      {error && <OutreachError message={error.message} />}

      <ul className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
        {OUTREACH_LISTS.map((list, i) => {
          const rows = results[i].data ?? [];
          const have = new Set(rows.map((r) => r.id as string));
          const contacted = rows.filter((r) => r.contacted_at).length;
          const missing = list.seed.filter((l) => !have.has(l.id)).length;
          return (
            <li key={list.slug}>
              <Link
                href={`/admin/outreach/${list.slug}`}
                className="flex h-full flex-col rounded-xl border border-neutral-200 bg-white p-5 hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <h2 className="text-lg font-semibold">{list.title}</h2>
                <p className="mt-1 text-sm text-neutral-500">{list.description}</p>
                {!error && (
                  <p className="mt-4 text-sm tabular-nums text-neutral-700">
                    {rows.length > 0 && `${rows.length} leads · ${contacted} contacted · ${rows.length - contacted} still to go`}
                    {missing > 0 && (
                      <span className="block font-medium text-amber-700">{missing} ready to import</span>
                    )}
                  </p>
                )}
                <span className="mt-auto pt-4 text-sm font-medium">Open list →</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
