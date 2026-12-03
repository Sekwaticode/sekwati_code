"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, formText } from "@/lib/auth";

type State = { error?: string; ok?: string };

function parseTasks(formData: FormData): string[] {
  return String(formData.get("tasks") ?? "")
    .split("\n")
    .map((t) => t.trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 50);
}

function parseOffset(formData: FormData) {
  const n = Math.round(Number(formData.get("day_offset") || 0));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 3650) : 0;
}

export async function createTemplate(_prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const name = formText(formData, "name", 200);
  if (!name) return { error: "Name is required." };
  const { data, error } = await supabase
    .from("project_templates")
    .insert({ name, description: formText(formData, "description", 2000) })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath("/admin/templates");
  redirect(`/admin/templates/${data.id}`);
}

export async function updateTemplate(id: string, _prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const name = formText(formData, "name", 200);
  if (!name) return { error: "Name is required." };
  const { error } = await supabase
    .from("project_templates")
    .update({ name, description: formText(formData, "description", 2000) })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/templates", "layout");
  return { ok: "Saved." };
}

export async function deleteTemplate(id: string) {
  const supabase = await requireStaff();
  await supabase.from("project_templates").delete().eq("id", id);
  revalidatePath("/admin/templates");
  redirect("/admin/templates");
}

export async function addTemplateMilestone(templateId: string, _prev: State, formData: FormData): Promise<State> {
  const supabase = await requireStaff();
  const title = formText(formData, "title", 200);
  if (!title) return { error: "Title is required." };
  const { data: last } = await supabase
    .from("template_milestones")
    .select("position")
    .eq("template_id", templateId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("template_milestones").insert({
    template_id: templateId,
    title,
    description: formText(formData, "description", 2000),
    day_offset: parseOffset(formData),
    tasks: parseTasks(formData),
    position: (last?.position ?? -1) + 1,
  });
  if (error) return { error: error.message };
  revalidatePath(`/admin/templates/${templateId}`);
  return {};
}

export async function updateTemplateMilestone(
  templateId: string,
  milestoneId: string,
  _prev: State,
  formData: FormData
): Promise<State> {
  const supabase = await requireStaff();
  const title = formText(formData, "title", 200);
  if (!title) return { error: "Title is required." };
  const { error } = await supabase
    .from("template_milestones")
    .update({
      title,
      description: formText(formData, "description", 2000),
      day_offset: parseOffset(formData),
      tasks: parseTasks(formData),
    })
    .eq("id", milestoneId)
    .eq("template_id", templateId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/templates/${templateId}`);
  return { ok: "Saved." };
}

export async function deleteTemplateMilestone(templateId: string, milestoneId: string) {
  const supabase = await requireStaff();
  await supabase.from("template_milestones").delete().eq("id", milestoneId).eq("template_id", templateId);
  revalidatePath(`/admin/templates/${templateId}`);
}

/** Turn an existing project's milestones and tasks into a reusable template. */
export async function saveProjectAsTemplate(projectId: string) {
  const supabase = await requireStaff();
  const { data: project } = await supabase
    .from("projects")
    .select("name, description, start_date")
    .eq("id", projectId)
    .maybeSingle();
  if (!project) return;

  const [{ data: milestones }, { data: tasks }] = await Promise.all([
    supabase.from("milestones").select("id, title, description, due_date, position").eq("project_id", projectId).order("position"),
    supabase.from("tasks").select("title, milestone_id, position").eq("project_id", projectId).order("position"),
  ]);

  const { data: template, error } = await supabase
    .from("project_templates")
    .insert({ name: `${project.name} (template)`, description: project.description })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const start = project.start_date ? new Date(`${project.start_date}T00:00:00Z`).getTime() : null;
  const rows = (milestones ?? []).map((m, i) => ({
    template_id: template.id,
    position: i,
    title: m.title,
    description: m.description,
    day_offset:
      start && m.due_date
        ? Math.max(0, Math.round((new Date(`${m.due_date}T00:00:00Z`).getTime() - start) / 86_400_000))
        : 0,
    tasks: (tasks ?? []).filter((t) => t.milestone_id === m.id).map((t) => t.title),
  }));
  if (rows.length > 0) await supabase.from("template_milestones").insert(rows);

  revalidatePath("/admin/templates");
  redirect(`/admin/templates/${template.id}`);
}
