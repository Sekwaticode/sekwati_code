"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff, formDate, formText } from "@/lib/auth";
import { UUID_RE } from "@/lib/portal/types";
import { PAYMENT_METHODS, todayISO, type DocKind, type PaymentMethod } from "@/lib/billing/types";
import { emailDocSent, emailPaymentReceipt } from "@/lib/email/events";
import { afterPayment } from "@/lib/automation/after-payment";
import { parseItems, parseVatDiscount, type ItemInput } from "@/lib/billing/parse";

export type FormState = { error?: string };
type Supabase = Awaited<ReturnType<typeof requireStaff>>;

function parseDoc(formData: FormData) {
  const money = parseVatDiscount(formData);
  if (typeof money === "string") return { error: money } as const;
  return {
    data: {
      bill_to: formText(formData, "bill_to", 1000),
      issue_date: formDate(formData, "issue_date") ?? todayISO(),
      due_date: formDate(formData, "due_date"),
      ...money,
      notes: formText(formData, "notes", 3000),
      create_project_on_payment: formData.get("kind") === "invoice" && formData.get("create_project_on_payment") === "on",
      project_template_id: UUID_RE.test(String(formData.get("project_template_id") ?? ""))
        ? String(formData.get("project_template_id"))
        : null,
    },
  } as const;
}

async function replaceItems(supabase: Supabase, docId: string, items: ItemInput[]) {
  await supabase.from("line_items").delete().eq("doc_id", docId);
  const { error } = await supabase
    .from("line_items")
    .insert(items.map((it, i) => ({ ...it, doc_id: docId, position: i })));
  return error;
}

export async function createDoc(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await requireStaff();
  const kind = formData.get("kind") === "quote" ? "quote" : ("invoice" as DocKind);
  const contactId = String(formData.get("contact_id") ?? "");
  const projectRaw = String(formData.get("project_id") ?? "");
  if (!UUID_RE.test(contactId)) return { error: "Choose a client." };

  const doc = parseDoc(formData);
  if ("error" in doc) return { error: doc.error };
  const items = parseItems(formData.get("items"));
  if (typeof items === "string") return { error: items };

  let projectId: string | null = null;
  if (UUID_RE.test(projectRaw)) {
    const { data: p } = await supabase.from("projects").select("contact_id").eq("id", projectRaw).maybeSingle();
    if (p?.contact_id !== contactId) return { error: "That project belongs to a different client." };
    projectId = projectRaw;
  }

  const { data, error } = await supabase
    .from("billing_docs")
    .insert({ ...doc.data, kind, contact_id: contactId, project_id: projectId })
    .select("id, number")
    .single();
  if (error) return { error: `Could not save: ${error.message}` };

  const itemError = await replaceItems(supabase, data.id, items);
  if (itemError) return { error: `Saved ${data.number}, but line items failed: ${itemError.message}` };

  revalidatePath("/admin", "layout");
  redirect(`/admin/billing/${data.id}`);
}

export async function updateDoc(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await requireStaff();
  const { data: current } = await supabase.from("billing_docs").select("status").eq("id", id).maybeSingle();
  if (!current) return { error: "Not found." };
  if (current.status !== "draft") return { error: "Only drafts can be edited. Move it back to draft first." };

  const doc = parseDoc(formData);
  if ("error" in doc) return { error: doc.error };
  const items = parseItems(formData.get("items"));
  if (typeof items === "string") return { error: items };

  const { error } = await supabase.from("billing_docs").update(doc.data).eq("id", id);
  if (error) return { error: error.message };
  const itemError = await replaceItems(supabase, id, items);
  if (itemError) return { error: itemError.message };

  revalidatePath("/admin", "layout");
  redirect(`/admin/billing/${id}`);
}

export async function setDocStatus(id: string, status: string) {
  const supabase = await requireStaff();
  const { data: doc } = await supabase
    .from("billing_docs")
    .select("kind, status, contact_id, number, amount_paid")
    .eq("id", id)
    .maybeSingle();
  if (!doc) return;

  const allowed: Record<string, string[]> = {
    // from → to
    "quote:draft": ["sent"],
    "quote:sent": ["accepted", "declined", "draft"],
    "quote:accepted": ["sent"],
    "quote:declined": ["sent"],
    "invoice:draft": ["sent"],
    "invoice:sent": ["void", "draft"],
    "invoice:partially_paid": ["void"],
    "invoice:paid": [],
    "invoice:void": [],
  };
  if (!allowed[`${doc.kind}:${doc.status}`]?.includes(status)) return;
  if (status === "draft" && Number(doc.amount_paid) > 0) return;

  const update: Record<string, unknown> = { status };
  if (status === "sent") update.sent_at = new Date().toISOString();
  if (status === "draft") update.sent_at = null;
  await supabase.from("billing_docs").update(update).eq("id", id);

  const verbs: Record<string, string> = {
    sent: "sent",
    accepted: "accepted",
    declined: "declined",
    void: "voided",
    draft: "moved back to draft",
  };
  await supabase.from("activities").insert({
    contact_id: doc.contact_id,
    type: "note",
    body: `${doc.kind === "quote" ? "Quote" : "Invoice"} ${doc.number} ${verbs[status]}.`,
  });

  if (status === "sent" && doc.status === "draft") await emailDocSent(id);

  // Keep the sales pipeline in step with quotes
  if (doc.kind === "quote") {
    const { data: contact } = await supabase.from("contacts").select("kind, status").eq("id", doc.contact_id).maybeSingle();
    if (contact?.kind === "lead") {
      if (status === "sent" && ["new", "contacted", "qualified"].includes(contact.status)) {
        await supabase.from("contacts").update({ status: "proposal" }).eq("id", doc.contact_id);
      }
      if (status === "accepted") {
        await supabase.from("contacts").update({ status: "won" }).eq("id", doc.contact_id);
      }
    }
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
}

export async function convertQuoteToInvoice(quoteId: string) {
  const supabase = await requireStaff();
  const { data: quote } = await supabase
    .from("billing_docs")
    .select("*, line_items(description, quantity, unit_price, position)")
    .eq("id", quoteId)
    .eq("kind", "quote")
    .maybeSingle();
  if (!quote) return;

  const { data: existing } = await supabase
    .from("billing_docs")
    .select("id")
    .eq("source_quote_id", quoteId)
    .maybeSingle();
  if (existing) redirect(`/admin/billing/${existing.id}`);

  const { data: settings } = await supabase
    .from("business_settings")
    .select("payment_terms_days, invoice_notes, auto_project_on_payment, auto_project_template_id")
    .eq("id", 1)
    .maybeSingle();
  const today = todayISO();
  const due = new Date(`${today}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + (settings?.payment_terms_days ?? 7));

  const { data: invoice, error } = await supabase
    .from("billing_docs")
    .insert({
      kind: "invoice",
      contact_id: quote.contact_id,
      project_id: quote.project_id,
      bill_to: quote.bill_to,
      issue_date: today,
      due_date: due.toISOString().slice(0, 10),
      vat_rate: quote.vat_rate,
      discount: quote.discount,
      notes: settings?.invoice_notes ?? null,
      source_quote_id: quote.id,
      // A quote without a project usually means new work: start the project once they pay
      create_project_on_payment: !quote.project_id && Boolean(settings?.auto_project_on_payment),
      project_template_id: settings?.auto_project_template_id ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  type Item = { description: string; quantity: number; unit_price: number; position: number };
  const items = ((quote.line_items ?? []) as Item[]).sort((a, b) => a.position - b.position);
  if (items.length > 0) {
    await supabase.from("line_items").insert(items.map((it) => ({ ...it, doc_id: invoice.id })));
  }

  if (quote.status !== "accepted") await setDocStatus(quote.id, "accepted");

  revalidatePath("/admin", "layout");
  redirect(`/admin/billing/${invoice.id}`);
}

export async function deleteDoc(id: string) {
  const supabase = await requireStaff();
  const { data: doc } = await supabase.from("billing_docs").select("status, kind").eq("id", id).maybeSingle();
  if (!doc || doc.status !== "draft") return;
  const { error } = await supabase.from("billing_docs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
  redirect(`/admin/billing?kind=${doc.kind}`);
}

export async function recordPayment(invoiceId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await requireStaff();
  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "eft") as PaymentMethod;
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter an amount above 0." };
  if (!PAYMENT_METHODS.includes(method)) return { error: "Choose a payment method." };

  const { data: inv } = await supabase
    .from("billing_docs")
    .select("contact_id, number, balance")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!inv) return { error: "Invoice not found." };

  const { error } = await supabase.from("payments").insert({
    invoice_id: invoiceId,
    amount: Math.round(amount * 100) / 100,
    method,
    paid_on: formDate(formData, "paid_on") ?? todayISO(),
    reference: formText(formData, "reference", 200),
    note: formText(formData, "note", 1000),
  });
  if (error) return { error: error.message };

  await supabase.from("activities").insert({
    contact_id: inv.contact_id,
    type: "note",
    body: `Payment of R${amount.toFixed(2)} recorded on invoice ${inv.number}.`,
  });

  if (formData.get("send_receipt") !== "off") await emailPaymentReceipt(invoiceId, amount);
  await afterPayment(invoiceId);

  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  return {};
}

export async function deletePayment(invoiceId: string, paymentId: string) {
  const supabase = await requireStaff();
  await supabase.from("payments").delete().eq("id", paymentId).eq("invoice_id", invoiceId);
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
}
