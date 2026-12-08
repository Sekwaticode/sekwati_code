import { createClient } from "@/lib/supabase/server";
import { WorkspaceDashboard } from "@/components/admin/workspace-dashboard";
import type { BoardProject, CalendarEvent, DashboardStat } from "@/components/ui/glassy-dashboard";
import { formatMoney } from "@/lib/crm/types";
import { addDaysISO, isOverdue, todayISO, type BillingDoc } from "@/lib/billing/types";
import { milestoneProgress, type MilestoneStatus, type ProjectStatus } from "@/lib/portal/types";
import { isServiceType, readDetails, type ServiceType } from "@/lib/projects/services";

export const metadata = { title: "Dashboard | Sekwaticode" };

type ProjectRow = {
  id: string;
  name: string;
  status: ProjectStatus;
  service_type: string;
  details: unknown;
  due_date: string | null;
  contacts: { name: string; company: string | null } | null;
  milestones: { status: MilestoneStatus }[];
  tasks: { done: boolean }[];
};

/** A timestamp as a South African calendar date. */
const sastDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date(iso));

export default async function DashboardPage() {
  const supabase = createClient();
  const today = todayISO();

  const [projectRes, milestoneRes, taskRes, followRes, invoiceRes] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, status, service_type, details, due_date, contacts(name, company), milestones(status), tasks(done)")
      .order("updated_at", { ascending: false }),
    supabase
      .from("milestones")
      .select("id, title, due_date, project_id")
      .not("due_date", "is", null)
      .neq("status", "approved")
      .limit(500),
    supabase
      .from("tasks")
      .select("id, title, due_date, project_id")
      .eq("done", false)
      .not("due_date", "is", null)
      .limit(500),
    supabase
      .from("follow_ups")
      .select("id, due_at, note, contact_id, contacts(name)")
      .is("done_at", null)
      .limit(300),
    supabase
      .from("billing_docs")
      .select("balance, due_date, kind, status")
      .eq("kind", "invoice")
      .in("status", ["sent", "partially_paid"]),
  ]);

  if (projectRes.error) {
    const missingColumn = /service_type|details/.test(projectRes.error.message);
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <p className="font-medium">The dashboard couldn&apos;t load projects.</p>
        <p className="mt-1">
          {missingColumn
            ? "Run supabase/migrations/0006_project_services.sql in the Supabase SQL editor, then refresh."
            : projectRes.error.message}
        </p>
      </div>
    );
  }

  const rows = (projectRes.data ?? []) as unknown as ProjectRow[];
  const projects: BoardProject[] = rows.map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    serviceType: isServiceType(p.service_type) ? p.service_type : "other",
    details: readDetails(p.details),
    client: p.contacts ? [p.contacts.name, p.contacts.company].filter(Boolean).join(" · ") : null,
    dueDate: p.due_date,
    progress: milestoneProgress(p.milestones),
    openTasks: p.tasks.filter((t) => !t.done).length,
    awaitingClient: p.milestones.some((m) => m.status === "awaiting_approval"),
    changesRequested: p.milestones.some((m) => m.status === "changes_requested"),
  }));
  const byId = new Map(projects.map((p) => [p.id, p]));
  const serviceOf = (id: string): ServiceType => byId.get(id)?.serviceType ?? "other";

  // Calendar: deadlines, milestones and tasks for projects that are still open, plus follow-ups
  const open = (id: string) => byId.get(id)?.status !== "completed";
  const events: CalendarEvent[] = [
    ...projects
      .filter((p) => p.dueDate && p.status !== "completed")
      .map((p) => ({
        id: `p-${p.id}`,
        date: p.dueDate!,
        title: p.name,
        kind: "deadline" as const,
        serviceType: p.serviceType,
        context: p.client ?? undefined,
        href: `/admin/projects/${p.id}`,
      })),
    ...((milestoneRes.data ?? []) as { id: string; title: string; due_date: string; project_id: string }[])
      .filter((m) => open(m.project_id))
      .map((m) => ({
        id: `m-${m.id}`,
        date: m.due_date,
        title: m.title,
        kind: "milestone" as const,
        serviceType: serviceOf(m.project_id),
        context: byId.get(m.project_id)?.name,
        href: `/admin/projects/${m.project_id}`,
      })),
    ...((taskRes.data ?? []) as { id: string; title: string; due_date: string; project_id: string }[])
      .filter((t) => open(t.project_id))
      .map((t) => ({
        id: `t-${t.id}`,
        date: t.due_date,
        title: t.title,
        kind: "task" as const,
        serviceType: serviceOf(t.project_id),
        context: byId.get(t.project_id)?.name,
        href: `/admin/projects/${t.project_id}`,
      })),
    ...((followRes.data ?? []) as unknown as {
      id: string;
      due_at: string;
      note: string | null;
      contact_id: string;
      contacts: { name: string } | null;
    }[]).map((f) => ({
      id: `f-${f.id}`,
      date: sastDate(f.due_at),
      title: f.note || `Follow up with ${f.contacts?.name ?? "contact"}`,
      kind: "follow_up" as const,
      serviceType: "follow_up" as const,
      context: f.contacts?.name,
      href: `/admin/contacts/${f.contact_id}`,
    })),
  ];

  const active = projects.filter((p) => p.status !== "completed" && p.status !== "on_hold");
  const weekAhead = addDaysISO(today, 7);
  const dueSoon = events.filter((e) => e.kind !== "follow_up" && e.date >= today && e.date <= weekAhead).length;
  const overdue = events.filter((e) => e.kind !== "follow_up" && e.date < today).length;
  const waiting = projects.filter((p) => p.awaitingClient || p.changesRequested).length;
  const invoices = (invoiceRes.data ?? []) as Pick<BillingDoc, "balance" | "due_date" | "kind" | "status">[];
  const owed = invoices.reduce((s, d) => s + Number(d.balance), 0);
  const owedOverdue = invoices.filter(isOverdue).reduce((s, d) => s + Number(d.balance), 0);

  const stats: DashboardStat[] = [
    {
      label: "Active projects",
      value: String(active.length),
      hint: `${projects.filter((p) => p.status === "on_hold").length} on hold`,
      href: "/admin/projects",
    },
    {
      label: "Due in the next 7 days",
      value: String(dueSoon),
      hint: overdue > 0 ? `${overdue} overdue` : "Nothing overdue",
      alert: overdue > 0,
    },
    { label: "With the client", value: String(waiting), hint: "Approvals and change requests" },
    {
      label: "Owed to you",
      value: formatMoney(owed),
      hint: owedOverdue > 0 ? `${formatMoney(owedOverdue)} overdue` : undefined,
      href: "/admin/billing?kind=invoice&filter=outstanding",
      alert: owedOverdue > 0,
    },
  ];

  return <WorkspaceDashboard today={today} projects={projects} events={events} stats={stats} />;
}
