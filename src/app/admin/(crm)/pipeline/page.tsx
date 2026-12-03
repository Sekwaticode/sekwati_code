import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PipelineBoard, type PipelineLead } from "@/components/admin/pipeline-board";
import { formatMoney, type ContactStatus } from "@/lib/crm/types";

export default async function PipelinePage() {
  const supabase = createClient();
  const [{ data: leadData }, { data: followData }] = await Promise.all([
    supabase
      .from("contacts")
      .select("id, name, company, status, estimated_value, service_interest")
      .eq("kind", "lead")
      .order("updated_at", { ascending: false }),
    supabase.from("follow_ups").select("contact_id, due_at").is("done_at", null).order("due_at"),
  ]);

  const nextFollowUp = new Map<string, string>();
  for (const f of followData ?? []) if (!nextFollowUp.has(f.contact_id)) nextFollowUp.set(f.contact_id, f.due_at);

  const leads: PipelineLead[] = (leadData ?? []).map((l) => ({
    ...(l as Omit<PipelineLead, "next_follow_up"> & { status: ContactStatus }),
    next_follow_up: nextFollowUp.get(l.id) ?? null,
  }));

  const open = leads.filter((l) => !["won", "lost"].includes(l.status));
  const openValue = open.reduce((s, l) => s + (Number(l.estimated_value) || 0), 0);
  const won = leads.filter((l) => l.status === "won").length;
  const lost = leads.filter((l) => l.status === "lost").length;
  const winRate = won + lost > 0 ? Math.round((won / (won + lost)) * 100) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Sales pipeline</h1>
          <p className="text-sm text-neutral-500">
            {open.length} open lead{open.length === 1 ? "" : "s"} worth {formatMoney(openValue)}
            {winRate !== null && ` · ${winRate}% win rate`}. Drag cards between stages.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/contacts/new?kind=lead">Add lead</Link>
        </Button>
      </div>
      <PipelineBoard leads={leads} />
    </div>
  );
}
