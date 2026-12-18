import { Input } from "@/components/ui/input";
import { SubmitButton } from "./submit-button";
import { selectClass } from "./styles";
import { ActionForm } from "@/components/shared/action-form";
import { addExpense } from "@/app/admin/(crm)/expenses/actions";
import { humanize } from "@/lib/portal/types";
import { todayISO } from "@/lib/billing/types";

const CATEGORIES = ["hosting", "domain", "software", "contractor", "advertising", "equipment", "other"];

/** Add-expense row. Pass `projectId` to lock it to a project, or `projects` to let the user choose. */
export function ExpenseForm({
  projectId,
  projects,
}: {
  projectId?: string;
  projects?: { id: string; name: string }[];
}) {
  return (
    <ActionForm action={addExpense} resetOnSuccess className="rounded-lg bg-neutral-50 p-4">
      {projectId && <input type="hidden" name="project_id" value={projectId} />}
      <div className="grid grid-cols-1 gap-2 tablet:grid-cols-[1fr_120px_140px_150px]">
        <Input name="description" required placeholder="e.g. Theme licence, freelancer" className="bg-white" aria-label="Description" />
        <Input name="amount" inputMode="decimal" required placeholder="Amount (R)" className="bg-white" aria-label="Amount" />
        <select name="category" defaultValue="other" className={`${selectClass} bg-white`} aria-label="Category">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {humanize(c)}
            </option>
          ))}
        </select>
        <Input name="spent_on" type="date" defaultValue={todayISO()} className="bg-white" aria-label="Date" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {projects && (
          <select name="project_id" defaultValue="" className={`${selectClass} max-w-xs bg-white`} aria-label="Project">
            <option value="">General (no project)</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        <SubmitButton size="sm" pendingText="Adding…">
          Add expense
        </SubmitButton>
      </div>
    </ActionForm>
  );
}
