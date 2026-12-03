import Link from "next/link";
import { Check, X } from "lucide-react";
import { completeFollowUp, deleteFollowUp } from "@/app/admin/(crm)/pipeline/actions";

export type FollowUpRow = {
  id: string;
  contact_id: string;
  due_at: string;
  note: string | null;
  contacts?: { name: string; company: string | null } | null;
};

const fmt = new Intl.DateTimeFormat("en-ZA", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Johannesburg",
});

/** List of open follow-ups with Done / remove buttons. Shows the contact name when `showContact` is set. */
export function FollowUpList({ items, showContact = false }: { items: FollowUpRow[]; showContact?: boolean }) {
  const now = Date.now();
  if (items.length === 0) return <p className="text-sm text-neutral-500">No follow-ups scheduled.</p>;
  return (
    <ul className="divide-y divide-neutral-100">
      {items.map((f) => {
        const overdue = new Date(f.due_at).getTime() < now;
        return (
          <li key={f.id} className="flex items-start justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className={overdue ? "font-medium text-red-700" : "text-neutral-800"}>
                {fmt.format(new Date(f.due_at))}
                {overdue && " · overdue"}
              </p>
              {showContact && f.contacts && (
                <Link href={`/admin/contacts/${f.contact_id}`} className="font-medium hover:underline">
                  {f.contacts.name}
                  {f.contacts.company && <span className="font-normal text-neutral-500"> · {f.contacts.company}</span>}
                </Link>
              )}
              {f.note && <p className="text-neutral-600">{f.note}</p>}
            </div>
            <div className="flex shrink-0 gap-1">
              <form action={completeFollowUp.bind(null, f.id)}>
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded border border-emerald-200 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-50"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden /> Done
                </button>
              </form>
              <form action={deleteFollowUp.bind(null, f.id)}>
                <button
                  type="submit"
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                  aria-label="Remove follow-up"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
