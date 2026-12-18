import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/admin/submit-button";
import { DeleteButton } from "@/components/admin/delete-button";
import { Pill, ProgressBar } from "@/components/shared/badges";
import { ActionForm } from "@/components/shared/action-form";
import { AutoSubmitSelect } from "@/components/shared/auto-submit-select";
import { FileUpload } from "@/components/shared/file-upload";
import { DocumentList } from "@/components/shared/document-list";
import {
  MILESTONE_STATUSES,
  formatDay,
  humanize,
  milestoneProgress,
  type Contract,
  type DocumentRow,
  type Milestone,
  type Project,
  type RequestRow,
} from "@/lib/portal/types";
import { addMilestone, deleteMilestone, deleteProject, setMilestoneStatus } from "../actions";
import { saveProjectAsTemplate } from "../../templates/actions";
import { TaskList, type TaskRow } from "@/components/admin/task-list";
import { ExpenseForm } from "@/components/admin/expense-form";
import { formatMoney } from "@/lib/crm/types";
import { SERVICES, detailList, detailText, isServiceType, readDetails } from "@/lib/projects/services";
import { STATUS_LABELS, type BillingDoc } from "@/lib/billing/types";

const MILESTONE_LABELS: Record<string, string> = {
  awaiting_approval: "Ready for client approval",
};

export default async function ProjectPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase
    .from("projects")
    .select("*, contacts(id, name, company)")
    .eq("id", params.id)
    .maybeSingle();
  if (!data) notFound();
  const project = data as Project & { contacts: { id: string; name: string; company: string | null } | null };

  const [milestonesRes, docsRes, requestsRes, contractsRes, tasksRes, billingRes, expensesRes] = await Promise.all([
    supabase.from("milestones").select("*").eq("project_id", project.id).order("position"),
    supabase.from("documents").select("*").eq("project_id", project.id).order("created_at", { ascending: false }),
    supabase.from("requests").select("*").eq("project_id", project.id).order("created_at", { ascending: false }),
    supabase.from("contracts").select("id, title, status, accepted_at").eq("project_id", project.id),
    supabase.from("tasks").select("id, title, done, due_date, milestone_id").eq("project_id", project.id).order("position"),
    supabase
      .from("billing_docs")
      .select("id, kind, number, status, total, balance, amount_paid")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("expenses")
      .select("id, description, amount, spent_on, category")
      .eq("project_id", project.id)
      .order("spent_on", { ascending: false }),
  ]);
  const expenses = (expensesRes.data ?? []) as { id: string; description: string; amount: number; spent_on: string; category: string }[];
  const milestones = (milestonesRes.data ?? []) as Milestone[];
  const documents = (docsRes.data ?? []) as DocumentRow[];
  const requests = (requestsRes.data ?? []) as RequestRow[];
  const contracts = (contractsRes.data ?? []) as Pick<Contract, "id" | "title" | "status" | "accepted_at">[];
  const tasks = (tasksRes.data ?? []) as TaskRow[];
  const billing = (billingRes.data ?? []) as Pick<BillingDoc, "id" | "kind" | "number" | "status" | "total" | "balance" | "amount_paid">[];
  const liveInvoices = billing.filter((b) => b.kind === "invoice" && b.status !== "void" && b.status !== "draft");
  const invoiced = liveInvoices.reduce((s, b) => s + Number(b.total), 0);
  const received = liveInvoices.reduce((s, b) => s + Number(b.amount_paid), 0);
  const spent = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const milestoneIds = new Set(milestones.map((m) => m.id));
  const generalTasks = tasks.filter((t) => !t.milestone_id || !milestoneIds.has(t.milestone_id));
  const tasksDone = tasks.filter((t) => t.done).length;

  return (
    <div className="space-y-6">
      <Link href="/admin/projects" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All projects
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          {project.contacts && (
            <Link href={`/admin/contacts/${project.contacts.id}`} className="text-neutral-500 hover:underline">
              {project.contacts.name}
              {project.contacts.company ? ` · ${project.contacts.company}` : ""}
            </Link>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-neutral-600">
            <Pill value={project.status} />
            {isServiceType(project.service_type) && (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                {SERVICES[project.service_type].label}
              </span>
            )}
            <span>Start: {formatDay(project.start_date)}</span>
            <span>Due: {formatDay(project.due_date)}</span>
          </div>
          {isServiceType(project.service_type) && (
            <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {SERVICES[project.service_type].fields.map((f) => {
                const details = readDetails(project.details);
                const value = f.kind === "list" ? detailList(details, f.key).join(", ") : detailText(details, f.key);
                return value ? (
                  <div key={f.key} className="flex gap-1">
                    <dt className="text-neutral-500">{f.label}:</dt>
                    <dd className="min-w-0">{value}</dd>
                  </div>
                ) : null;
              })}
            </dl>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/admin/projects/${project.id}/edit`}>Edit</Link>
          </Button>
          {milestones.length > 0 && (
            <form action={saveProjectAsTemplate.bind(null, project.id)}>
              <Button type="submit" variant="outline" size="sm">
                Save as template
              </Button>
            </form>
          )}
          <DeleteButton
            action={deleteProject.bind(null, project.id)}
            name={project.name}
            message={`Delete "${project.name}" with all its milestones and files? This can't be undone.`}
          />
        </div>
      </div>

      {project.description && (
        <p className="whitespace-pre-wrap rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6 text-sm text-neutral-700">
          {project.description}
        </p>
      )}

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-medium">Milestones</h2>
          <div className="w-full max-w-xs">
            <ProgressBar percent={milestoneProgress(milestones)} />
          </div>
        </div>
        <p className="mt-1 text-xs text-neutral-500">
          Set a milestone to &quot;Ready for client approval&quot; and the client can approve it or ask for changes in
          their portal. Tasks are internal; clients don&apos;t see them.
          {tasks.length > 0 && ` ${tasksDone} of ${tasks.length} tasks done.`}
        </p>

        <ol className="mt-4 divide-y divide-neutral-100">
          {milestones.map((m, i) => (
            <li key={m.id} className="flex flex-col gap-3 py-3 tablet:flex-row tablet:items-start tablet:justify-between">
              <div className="w-full min-w-0 tablet:w-auto tablet:flex-1">
                <p className="font-medium">
                  <span className="text-neutral-400">{i + 1}.</span> {m.title}
                </p>
                {m.description && <p className="mt-0.5 text-sm text-neutral-600">{m.description}</p>}
                <p className="mt-1 text-xs text-neutral-500">
                  Due {formatDay(m.due_date)}
                  {m.responded_at && ` · client responded ${formatDay(m.responded_at)}`}
                </p>
                {m.client_feedback && (
                  <p className="mt-2 rounded-md bg-red-50 p-2 text-sm text-red-900">
                    <span className="font-medium">Client feedback:</span> {m.client_feedback}
                  </p>
                )}
                <div className="mt-2 border-l-2 border-neutral-100 pl-3">
                  <TaskList
                    projectId={project.id}
                    milestoneId={m.id}
                    tasks={tasks.filter((t) => t.milestone_id === m.id)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <form action={setMilestoneStatus.bind(null, project.id, m.id)}>
                  <AutoSubmitSelect
                    name="status"
                    label={`Status of ${m.title}`}
                    defaultValue={m.status}
                    className="w-[210px]"
                    options={MILESTONE_STATUSES.map((s) => ({ value: s, label: MILESTONE_LABELS[s] ?? humanize(s) }))}
                  />
                </form>
                <form action={deleteMilestone.bind(null, project.id, m.id)}>
                  <button
                    type="submit"
                    className="rounded p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete milestone ${m.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </li>
          ))}
          {milestones.length === 0 && <li className="py-3 text-sm text-neutral-500">No milestones yet.</li>}
          <li className="py-3">
            <p className="text-sm font-medium text-neutral-600">General tasks</p>
            <div className="mt-1">
              <TaskList projectId={project.id} milestoneId={null} tasks={generalTasks} />
            </div>
          </li>
        </ol>

        <ActionForm
          action={addMilestone.bind(null, project.id)}
          resetOnSuccess
          className="mt-4 space-y-3 rounded-lg bg-neutral-50 p-4"
        >
          <p className="text-sm font-medium">Add milestone</p>
          <div className="flex flex-wrap gap-3">
            <Input name="title" placeholder="Title" required className="max-w-xs bg-white" />
            <Input name="due_date" type="date" className="max-w-[170px] bg-white" aria-label="Due date" />
          </div>
          <Textarea name="description" rows={2} placeholder="Description (optional)" className="bg-white" />
          <SubmitButton size="sm" pendingText="Adding…">
            Add milestone
          </SubmitButton>
        </ActionForm>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
          <h2 className="font-medium">Files</h2>
          <div className="mt-4">
            <FileUpload projectId={project.id} />
          </div>
          <div className="mt-4">
            <DocumentList documents={documents} canDelete viewer="staff" />
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
            <h2 className="font-medium">Money</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm tablet:grid-cols-4">
              <div>
                <dt className="text-neutral-500">Invoiced</dt>
                <dd className="font-medium tabular-nums">{formatMoney(invoiced)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Received</dt>
                <dd className="font-medium tabular-nums">{formatMoney(received)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Expenses</dt>
                <dd className="font-medium tabular-nums">{formatMoney(spent)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Profit so far</dt>
                <dd className={`font-semibold tabular-nums ${received - spent < 0 ? "text-red-600" : "text-emerald-700"}`}>
                  {formatMoney(received - spent)}
                </dd>
              </div>
            </dl>
            {expenses.length > 0 && (
              <ul className="mt-4 divide-y divide-neutral-100 text-sm">
                {expenses.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3 py-1.5">
                    <span>
                      {e.description} <span className="text-xs text-neutral-500">· {formatDay(e.spent_on)}</span>
                    </span>
                    <span className="tabular-nums">{formatMoney(Number(e.amount))}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3">
              <ExpenseForm projectId={project.id} />
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-medium">Quotes & invoices</h2>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/billing/new?kind=quote&project=${project.id}`}>New quote</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/billing/new?kind=invoice&project=${project.id}`}>New invoice</Link>
                </Button>
              </div>
            </div>
            <ul className="mt-3 divide-y divide-neutral-100">
              {billing.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link href={`/admin/billing/${b.id}`} className="font-mono hover:underline">
                    {b.number}
                  </Link>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums text-neutral-600">{formatMoney(Number(b.total))}</span>
                    <Pill value={b.status} labels={STATUS_LABELS} />
                  </span>
                </li>
              ))}
              {billing.length === 0 && <li className="py-2 text-sm text-neutral-500">None yet.</li>}
            </ul>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
            <h2 className="font-medium">Requests</h2>
            <ul className="mt-3 divide-y divide-neutral-100">
              {requests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link href={`/admin/requests/${r.id}`} className="hover:underline">
                    <span className="text-neutral-500">{humanize(r.type)}:</span> {r.title}
                  </Link>
                  <Pill value={r.status} />
                </li>
              ))}
              {requests.length === 0 && <li className="py-2 text-sm text-neutral-500">No requests.</li>}
            </ul>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Contracts</h2>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/admin/contracts/new?project=${project.id}`}>New contract</Link>
              </Button>
            </div>
            <ul className="mt-3 divide-y divide-neutral-100">
              {contracts.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link href={`/admin/contracts/${c.id}`} className="hover:underline">
                    {c.title}
                  </Link>
                  <Pill value={c.status} />
                </li>
              ))}
              {contracts.length === 0 && <li className="py-2 text-sm text-neutral-500">No contracts.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
