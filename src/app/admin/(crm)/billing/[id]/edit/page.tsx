import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BillingForm } from "@/components/admin/billing-form";
import type { BillingDoc, LineItem } from "@/lib/billing/types";
import { updateDoc } from "../../actions";

export default async function EditBillingDocPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [{ data }, { data: templates }] = await Promise.all([
    supabase.from("billing_docs").select("*, line_items(*)").eq("id", params.id).maybeSingle(),
    supabase.from("project_templates").select("id, name").order("name"),
  ]);
  if (!data) notFound();
  const doc = data as BillingDoc & {
    line_items: LineItem[];
    create_project_on_payment: boolean;
    project_template_id: string | null;
  };
  if (doc.status !== "draft") redirect(`/admin/billing/${doc.id}`);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold">Edit {doc.number}</h1>
      <BillingForm
        kind={doc.kind}
        action={updateDoc.bind(null, doc.id)}
        templates={doc.project_id ? undefined : templates ?? []}
        defaults={{
          create_project_on_payment: doc.create_project_on_payment,
          project_template_id: doc.project_template_id,
          bill_to: doc.bill_to ?? "",
          issue_date: doc.issue_date,
          due_date: doc.due_date ?? "",
          vat_rate: Number(doc.vat_rate),
          discount: Number(doc.discount),
          notes: doc.notes ?? "",
          items: doc.line_items
            .sort((a, b) => a.position - b.position)
            .map((it) => ({ description: it.description, quantity: Number(it.quantity), unit_price: Number(it.unit_price) })),
        }}
        cancelHref={`/admin/billing/${doc.id}`}
      />
    </div>
  );
}
