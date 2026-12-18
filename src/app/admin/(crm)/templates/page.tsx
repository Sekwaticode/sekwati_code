import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TemplateDetailsForm } from "@/components/admin/template-forms";
import { createTemplate } from "./actions";

export default async function TemplatesPage() {
  const supabase = createClient();
  const { data } = await supabase
    .from("project_templates")
    .select("id, name, description, template_milestones(id, tasks)")
    .order("name");
  const templates = (data ?? []) as {
    id: string;
    name: string;
    description: string | null;
    template_milestones: { id: string; tasks: string[] }[];
  }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Project templates</h1>
        <p className="text-sm text-neutral-500">
          Reusable milestones and tasks. Pick a template when creating a project and it&apos;s filled in for you, with
          due dates counted from the project start date.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
        {templates.map((t) => {
          const tasks = t.template_milestones.reduce((s, m) => s + m.tasks.length, 0);
          return (
            <Link
              key={t.id}
              href={`/admin/templates/${t.id}`}
              className="block rounded-xl border border-neutral-200 bg-white p-5 hover:border-neutral-300 hover:shadow-sm"
            >
              <p className="font-medium">{t.name}</p>
              {t.description && <p className="mt-1 text-sm text-neutral-600">{t.description}</p>}
              <p className="mt-2 text-xs text-neutral-500">
                {t.template_milestones.length} milestones · {tasks} tasks
              </p>
            </Link>
          );
        })}
      </div>

      <section className="max-w-xl rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <h2 className="mb-4 font-medium">New template</h2>
        <TemplateDetailsForm action={createTemplate} submitText="Create template" />
      </section>
    </div>
  );
}
