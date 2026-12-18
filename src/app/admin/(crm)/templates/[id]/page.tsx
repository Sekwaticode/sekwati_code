import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/admin/delete-button";
import { TemplateDetailsForm, TemplateMilestoneForm } from "@/components/admin/template-forms";
import {
  addTemplateMilestone,
  deleteTemplate,
  deleteTemplateMilestone,
  updateTemplate,
  updateTemplateMilestone,
} from "../actions";

type TemplateMilestone = {
  id: string;
  position: number;
  title: string;
  description: string | null;
  day_offset: number;
  tasks: string[];
};

export default async function TemplatePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase
    .from("project_templates")
    .select("id, name, description, template_milestones(*)")
    .eq("id", params.id)
    .maybeSingle();
  if (!data) notFound();
  const template = data as { id: string; name: string; description: string | null; template_milestones: TemplateMilestone[] };
  const milestones = [...template.template_milestones].sort((a, b) => a.position - b.position);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/templates" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All templates
      </Link>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="min-w-0 text-2xl font-semibold">{template.name}</h1>
          <DeleteButton
            action={deleteTemplate.bind(null, template.id)}
            name={template.name}
            message={`Delete the template "${template.name}"? Projects already created from it are not affected.`}
          />
        </div>
        <div className="mt-4">
          <TemplateDetailsForm
            action={updateTemplate.bind(null, template.id)}
            defaults={{ name: template.name, description: template.description }}
            submitText="Save details"
          />
        </div>
      </section>

      <h2 className="text-lg font-medium">Milestones</h2>
      {milestones.map((m, i) => (
        <section key={m.id} className="rounded-xl border border-neutral-200 bg-neutral-50 p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-neutral-500">Milestone {i + 1}</p>
            <form action={deleteTemplateMilestone.bind(null, template.id, m.id)}>
              <button type="submit" className="text-xs text-red-600 hover:underline">
                Remove
              </button>
            </form>
          </div>
          <TemplateMilestoneForm
            action={updateTemplateMilestone.bind(null, template.id, m.id)}
            defaults={m}
            submitText="Save milestone"
          />
        </section>
      ))}

      <section className="rounded-xl border border-dashed border-neutral-300 bg-white p-5">
        <p className="mb-3 text-sm font-semibold">Add milestone</p>
        <TemplateMilestoneForm action={addTemplateMilestone.bind(null, template.id)} submitText="Add milestone" resetOnSuccess />
      </section>
    </div>
  );
}
