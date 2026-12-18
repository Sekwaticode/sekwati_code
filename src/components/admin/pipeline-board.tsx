"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { moveLead } from "@/app/admin/(crm)/pipeline/actions";
import { formatMoney, label, type ContactStatus } from "@/lib/crm/types";

export type PipelineLead = {
  id: string;
  name: string;
  company: string | null;
  status: ContactStatus;
  estimated_value: number | null;
  service_interest: string | null;
  next_follow_up: string | null; // ISO
};

const OPEN_STAGES: ContactStatus[] = ["new", "contacted", "qualified", "proposal"];
const CLOSED_STAGES: ContactStatus[] = ["won", "lost"];

export function PipelineBoard({ leads }: { leads: PipelineLead[] }) {
  // Local copy so cards move instantly; re-synced whenever the server sends fresh data
  const [optimistic, setLocal] = useState(leads);
  useEffect(() => setLocal(leads), [leads]);
  const [, startTransition] = useTransition();
  const [dragOver, setDragOver] = useState<ContactStatus | null>(null);

  function move(id: string, status: ContactStatus) {
    setLocal((state) => state.map((l) => (l.id === id ? { ...l, status } : l)));
    startTransition(async () => {
      await moveLead(id, status);
    });
  }

  const now = Date.now();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {OPEN_STAGES.map((stage) => {
          const items = optimistic.filter((l) => l.status === stage);
          const value = items.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
          return (
            <section
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(stage);
              }}
              onDragLeave={() => setDragOver((s) => (s === stage ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) move(id, stage);
              }}
              className={`flex min-h-[200px] flex-col rounded-xl border bg-neutral-100/70 p-3 transition ${
                dragOver === stage ? "border-indigo-400 bg-indigo-50" : "border-neutral-200"
              }`}
            >
              <header className="mb-3 flex items-baseline justify-between px-1">
                <h2 className="text-sm font-semibold">
                  {label(stage)} <span className="font-normal text-neutral-500">· {items.length}</span>
                </h2>
                <span className="text-xs tabular-nums text-neutral-500">{formatMoney(value)}</span>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {items.map((lead) => {
                  const overdue = lead.next_follow_up && new Date(lead.next_follow_up).getTime() < now;
                  return (
                    <li
                      key={lead.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", lead.id)}
                      className="cursor-grab rounded-lg border border-neutral-200 bg-white p-3 text-sm shadow-sm active:cursor-grabbing"
                    >
                      <Link href={`/admin/contacts/${lead.id}`} className="font-medium hover:underline">
                        {lead.name}
                      </Link>
                      {lead.company && <p className="text-xs text-neutral-500">{lead.company}</p>}
                      {lead.service_interest && <p className="mt-1 text-xs text-neutral-600">{lead.service_interest}</p>}
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                        <span className="tabular-nums text-neutral-700">{formatMoney(lead.estimated_value)}</span>
                        {lead.next_follow_up && (
                          <span className={overdue ? "font-medium text-red-600" : "text-neutral-500"}>
                            {overdue ? "Overdue " : "Follow up "}
                            {new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short" }).format(
                              new Date(lead.next_follow_up)
                            )}
                          </span>
                        )}
                      </div>
                      {/* Keyboard/mobile friendly alternative to dragging */}
                      <select
                        aria-label={`Move ${lead.name}`}
                        value={lead.status}
                        onChange={(e) => move(lead.id, e.target.value as ContactStatus)}
                        className="mt-2 w-full rounded border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs"
                      >
                        {[...OPEN_STAGES, ...CLOSED_STAGES].map((s) => (
                          <option key={s} value={s}>
                            Move to: {label(s)}
                          </option>
                        ))}
                      </select>
                    </li>
                  );
                })}
                {items.length === 0 && (
                  <li className="rounded-lg border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-400">
                    Drop leads here
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
        {CLOSED_STAGES.map((stage) => {
          const items = optimistic.filter((l) => l.status === stage);
          const value = items.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
          return (
            <section
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(stage);
              }}
              onDragLeave={() => setDragOver((s) => (s === stage ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) move(id, stage);
              }}
              className={`rounded-xl border p-4 text-sm transition ${
                dragOver === stage
                  ? "border-indigo-400 bg-indigo-50"
                  : stage === "won"
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-neutral-200 bg-white"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold">
                  {label(stage)} <span className="font-normal text-neutral-500">· {items.length}</span>
                </h2>
                <span className="text-xs tabular-nums text-neutral-600">{formatMoney(value)}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {stage === "won"
                  ? "Drop a lead here when they say yes. Convert them to a client from their contact page."
                  : "Drop leads here that didn't go ahead."}
              </p>
              {items.length > 0 && (
                <p className="mt-2 text-xs text-neutral-600">
                  {items
                    .slice(0, 6)
                    .map((l) => l.name)
                    .join(", ")}
                  {items.length > 6 ? ` and ${items.length - 6} more` : ""}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
