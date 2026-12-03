"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { selectClass } from "./styles";
import { importLeads, markLeadContacted, unmarkLeadContacted } from "@/app/admin/(crm)/outreach/actions";

export type OutreachLead = {
  id: string;
  name: string;
  practice: string | null;
  mobile: string;
  town: string | null;
  ncr_number: string | null;
  registered_on: string | null;
  message: string;
  contacted_at: string | null;
  contact_id: string | null;
};

const PAGE = 60;
const fmtNum = (m: string) => m.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");
const waLink = (l: OutreachLead) =>
  `https://wa.me/27${l.mobile.replace(/\D/g, "").replace(/^0/, "")}?text=${encodeURIComponent(l.message)}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });

export function OutreachList({ leads: initial }: { leads: OutreachLead[] }) {
  const [leads, setLeads] = useState(initial);
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<"todo" | "opened" | "all">("todo");
  const [shown, setShown] = useState(PAGE);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [, startTransition] = useTransition();

  const flash = (text: string, error = false) => {
    setToast({ text, error });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), error ? 5000 : 2000);
  };
  const patch = (id: string, change: Partial<OutreachLead>) =>
    setLeads((all) => all.map((l) => (l.id === id ? { ...l, ...change } : l)));

  const contacted = leads.filter((l) => l.contacted_at).length;
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const digits = t.replace(/\s/g, "");
    return leads.filter((l) => {
      if (mode === "todo" && l.contacted_at) return false;
      if (mode === "opened" && !l.contacted_at) return false;
      if (!t) return true;
      const text = [l.name, l.practice, l.town, l.ncr_number].join(" ").toLowerCase();
      return text.includes(t) || (digits.length > 2 && l.mobile.includes(digits));
    });
  }, [leads, q, mode]);

  function open(l: OutreachLead) {
    // The link itself opens WhatsApp; this records it in Supabase at the same time.
    if (l.contacted_at) return;
    const before = l.contacted_at;
    patch(l.id, { contacted_at: new Date().toISOString() });
    startTransition(async () => {
      const res = await markLeadContacted(l.id);
      if (res.error) {
        patch(l.id, { contacted_at: before });
        flash(`Couldn't save "${l.name}" as contacted: ${res.error}`, true);
      } else {
        patch(l.id, { contact_id: res.contactId ?? l.contact_id });
        flash(`${l.name} saved as contacted`);
      }
    });
  }

  function undo(l: OutreachLead) {
    const before = l.contacted_at;
    patch(l.id, { contacted_at: null });
    startTransition(async () => {
      const res = await unmarkLeadContacted(l.id);
      if (res.error) {
        patch(l.id, { contacted_at: before });
        flash(res.error, true);
      }
    });
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash(done);
    } catch {
      flash("Copy was blocked by the browser. Open the preview and select the text.", true);
    }
  }

  function copyContacted() {
    const done = leads
      .filter((l) => l.contacted_at)
      .sort((a, b) => a.contacted_at!.localeCompare(b.contacted_at!))
      .map((l) => [l.name, l.mobile, l.ncr_number ?? "", l.contacted_at!.slice(0, 10)].join(" | "));
    if (!done.length) return flash("No contacted leads yet");
    copy(done.join("\n"), `${done.length} contacted leads copied`);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 sm:max-w-md">
        {[
          [leads.length, "leads"],
          [contacted, "contacted"],
          [leads.length - contacted, "still to go"],
        ].map(([n, text]) => (
          <div key={text} className="rounded-xl border border-neutral-200 bg-white px-4 py-3">
            <p className="text-2xl font-semibold tabular-nums">{n}</p>
            <p className="text-xs text-neutral-500">{text}</p>
          </div>
        ))}
      </div>

      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-neutral-200 bg-neutral-50 py-3">
        <Input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setShown(PAGE);
          }}
          placeholder="Search name, practice, town or number"
          aria-label="Search leads"
          className="min-w-[220px] flex-1 bg-white"
        />
        <select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value as typeof mode);
            setShown(PAGE);
          }}
          aria-label="Show"
          className={`${selectClass} w-auto bg-white`}
        >
          <option value="todo">Not contacted yet</option>
          <option value="opened">Contacted</option>
          <option value="all">All leads</option>
        </select>
        <button
          type="button"
          onClick={copyContacted}
          className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm font-medium hover:bg-neutral-100"
        >
          Copy contacted list
        </button>
        <span className="text-xs text-neutral-500">{rows.length} shown</span>
      </div>

      {!rows.length ? (
        <p className="py-10 text-sm text-neutral-500">No leads match.</p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
          {rows.slice(0, shown).map((l) => (
            <li
              key={l.id}
              className={`grid gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${
                l.contacted_at ? "bg-emerald-50/60" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="font-medium">
                  {l.name}
                  {l.contacted_at && (
                    <span className="ml-2 rounded-full bg-emerald-600 px-2 py-0.5 align-[2px] text-xs font-semibold text-white">
                      Contacted {day(l.contacted_at)}
                    </span>
                  )}
                </p>
                <p className="text-sm text-neutral-500">
                  {[l.practice, l.town, fmtNum(l.mobile), l.ncr_number, l.registered_on && `Reg. ${l.registered_on}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                <a
                  href={waLink(l)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => open(l)}
                  className="inline-flex h-10 items-center rounded-md bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Open in WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => copy(l.message, "Message copied")}
                  className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm font-medium hover:bg-neutral-100"
                >
                  Copy message
                </button>
                {l.contact_id && (
                  <Link
                    href={`/admin/contacts/${l.contact_id}`}
                    className="inline-flex h-10 items-center rounded-md border border-neutral-200 bg-white px-3 text-sm font-medium hover:bg-neutral-100"
                  >
                    Contact
                  </Link>
                )}
                {l.contacted_at && (
                  <button
                    type="button"
                    onClick={() => undo(l)}
                    className="h-10 rounded-md px-3 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    Unmark
                  </button>
                )}
              </div>
              <details className="sm:col-span-2">
                <summary className="cursor-pointer text-sm text-neutral-500">Preview message</summary>
                <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-sans text-sm">
                  {l.message}
                </pre>
              </details>
            </li>
          ))}
        </ul>
      )}
      {rows.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="w-full rounded-md border border-neutral-200 bg-white py-2 text-sm font-medium hover:bg-neutral-100"
        >
          Show more ({rows.length - shown} left)
        </button>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2 text-sm text-white shadow-lg ${
            toast.error ? "bg-red-600" : "bg-neutral-900"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export function ImportLeadsButton({ missing }: { missing: number }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await importLeads();
            setMsg(res.error ? { text: res.error, error: true } : { text: res.ok ?? "Done." });
          })
        }
        className="h-10 rounded-md bg-neutral-900 px-4 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
      >
        {pending ? "Importing…" : `Import ${missing} lead${missing === 1 ? "" : "s"}`}
      </button>
      {msg && <span className={`text-sm ${msg.error ? "text-red-600" : "text-emerald-700"}`}>{msg.text}</span>}
    </div>
  );
}
