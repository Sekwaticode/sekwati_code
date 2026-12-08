import { createClient } from "@/lib/supabase/server";
import { ProjectForm } from "@/components/admin/project-form";
import { createProject } from "../actions";
import { isServiceType } from "@/lib/projects/services";

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: { contact?: string; service?: string };
}) {
  const supabase = createClient();
  const [{ data }, { data: templates }] = await Promise.all([
    supabase
      .from("contacts")
      .select("id, name, company, kind")
      .order("kind", { ascending: true }) // "client" sorts before "lead"
      .order("name"),
    supabase.from("project_templates").select("id, name").order("name"),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">New project</h1>
      <ProjectForm
        action={createProject}
        contacts={data ?? []}
        templates={templates ?? []}
        defaultContactId={searchParams.contact}
        defaultServiceType={isServiceType(searchParams.service) ? searchParams.service : undefined}
        cancelHref={searchParams.contact ? `/admin/contacts/${searchParams.contact}` : "/admin/projects"}
      />
    </div>
  );
}
