import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDaysISO, todayISO } from "@/lib/billing/types";

/** Copy a template's milestones and tasks into a project. Due dates count from the start date (or today). */
export async function applyTemplate(
  supabase: SupabaseClient,
  projectId: string,
  templateId: string,
  startDate: string | null
) {
  const { data: rows } = await supabase
    .from("template_milestones")
    .select("title, description, day_offset, tasks, position")
    .eq("template_id", templateId)
    .order("position");
  if (!rows || rows.length === 0) return;

  const start = startDate ?? todayISO();
  const { data: created } = await supabase
    .from("milestones")
    .insert(
      rows.map((r, i) => ({
        project_id: projectId,
        title: r.title,
        description: r.description,
        position: i,
        due_date: addDaysISO(start, r.day_offset),
      }))
    )
    .select("id, position");
  if (!created) return;

  const tasks = rows.flatMap((r, i) => {
    const milestone = created.find((c) => c.position === i);
    return (r.tasks as string[]).map((title, j) => ({
      project_id: projectId,
      milestone_id: milestone?.id ?? null,
      title,
      position: i * 100 + j,
      due_date: addDaysISO(start, r.day_offset),
    }));
  });
  if (tasks.length > 0) await supabase.from("tasks").insert(tasks);
}
