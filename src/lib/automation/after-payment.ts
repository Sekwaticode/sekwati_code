import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { applyTemplate } from "@/lib/projects/apply-template";
import { todayISO } from "@/lib/billing/types";
import { emailAutoProject } from "@/lib/email/events";

/**
 * Runs after a payment is recorded. If the invoice is set to "create project when paid"
 * and the payment rule is met, creates the project from a template, links it to the invoice
 * and turns the lead into a client. Returns the new project id, if any.
 */
export async function afterPayment(invoiceId: string): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const [{ data: inv }, { data: settings }] = await Promise.all([
    admin
      .from("billing_docs")
      .select(
        "id, number, contact_id, project_id, status, amount_paid, create_project_on_payment, project_template_id, source_quote_id, line_items(description, position), contacts(name, company, kind)"
      )
      .eq("id", invoiceId)
      .maybeSingle(),
    admin
      .from("business_settings")
      .select("auto_project_on_payment, auto_project_trigger, auto_project_template_id")
      .eq("id", 1)
      .maybeSingle(),
  ]);
  if (!inv || !settings?.auto_project_on_payment || !inv.create_project_on_payment || inv.project_id) return null;

  const triggered =
    settings.auto_project_trigger === "paid_in_full" ? inv.status === "paid" : Number(inv.amount_paid) > 0;
  if (!triggered) return null;

  const contact = inv.contacts as unknown as { name: string; company: string | null; kind: string } | null;
  const items = ((inv.line_items ?? []) as { description: string; position: number }[]).sort((a, b) => a.position - b.position);
  const firstLine = items[0]?.description.split("\n")[0].trim();
  const name = (firstLine || `Project for ${contact?.company ?? contact?.name ?? "client"}`).slice(0, 200);
  const start = todayISO();

  const { data: project, error } = await admin
    .from("projects")
    .insert({ contact_id: inv.contact_id, name, status: "in_progress", start_date: start })
    .select("id")
    .single();
  if (error || !project) {
    console.error("[auto project] could not create project", error);
    return null;
  }

  // Link it, guarding against two payments racing each other
  const { data: linked } = await admin
    .from("billing_docs")
    .update({ project_id: project.id })
    .eq("id", inv.id)
    .is("project_id", null)
    .select("id");
  if (!linked || linked.length === 0) {
    await admin.from("projects").delete().eq("id", project.id);
    return null;
  }
  if (inv.source_quote_id) {
    await admin.from("billing_docs").update({ project_id: project.id }).eq("id", inv.source_quote_id).is("project_id", null);
  }

  const templateId = inv.project_template_id ?? settings.auto_project_template_id;
  if (templateId) await applyTemplate(admin, project.id, templateId, start);

  if (contact?.kind === "lead") {
    await admin.from("contacts").update({ kind: "client", status: "active" }).eq("id", inv.contact_id);
  }
  await admin.from("activities").insert({
    contact_id: inv.contact_id,
    type: "note",
    body: `Project "${name}" created automatically after payment on ${inv.number}.`,
  });

  await emailAutoProject(project.id, inv.number);
  return project.id;
}
