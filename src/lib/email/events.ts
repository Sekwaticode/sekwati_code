import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { day, link, notifyClient, notifyStaff, rand } from "./notify";
import { renderEmail, type EmailContent } from "./template";
import { sendEmail, type EmailResult } from "./send";

async function sendDirect(
  to: string,
  contactId: string,
  msg: Omit<EmailContent, "businessName"> & { subject: string; kind: string }
): Promise<EmailResult> {
  const admin = createAdminClient();
  const { data: s } = (await admin?.from("business_settings").select("business_name, email, notify_email").eq("id", 1).maybeSingle()) ?? {
    data: null,
  };
  const { html, text } = renderEmail({ ...msg, businessName: s?.business_name ?? "Sekwaticode" });
  const result = await sendEmail({
    to,
    subject: msg.subject,
    html,
    text,
    kind: msg.kind,
    contactId,
    replyTo: s?.notify_email || s?.email,
  });
  return result;
}

// One function per event. Each looks up what it needs with the server key and never throws.
async function safely(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    console.error("[email event]", e);
  }
}

// ---------- To clients ----------

export function emailDocSent(docId: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: d } = (await admin!
      .from("billing_docs")
      .select("kind, number, total, due_date, contact_id")
      .eq("id", docId)
      .maybeSingle()) as { data: { kind: string; number: string; total: number; due_date: string | null; contact_id: string } | null };
    if (!d) return;
    const isQuote = d.kind === "quote";
    await notifyClient(d.contact_id, {
      kind: isQuote ? "quote_sent" : "invoice_sent",
      subject: `${isQuote ? "Quote" : "Invoice"} ${d.number} from Sekwaticode`,
      heading: isQuote ? `Your quote ${d.number}` : `Invoice ${d.number}`,
      paragraphs: isQuote
        ? ["Thanks for your interest. Your quote is ready to view."]
        : ["Your invoice is ready. Banking details and the payment reference are on the invoice."],
      details: [
        ["Number", d.number],
        ["Total", rand(Number(d.total))],
        ...(d.due_date ? ([[isQuote ? "Valid until" : "Due", day(d.due_date)]] as [string, string][]) : []),
      ],
      button: { label: isQuote ? "View quote" : "View invoice", url: link(`/billing/${docId}/print`) },
    });
  });
}

export function emailPaymentReceipt(invoiceId: string, amount: number) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: d } = await admin!
      .from("billing_docs")
      .select("number, balance, contact_id")
      .eq("id", invoiceId)
      .maybeSingle();
    if (!d) return;
    const balance = Number(d.balance);
    await notifyClient(d.contact_id, {
      kind: "payment_receipt",
      subject: `Payment received for ${d.number}. Thank you!`,
      heading: "Payment received",
      paragraphs: [
        balance > 0
          ? `We've received your payment of ${rand(amount)}. Thank you!`
          : `We've received your payment of ${rand(amount)}. Your invoice is now paid in full. Thank you!`,
      ],
      details: [
        ["Invoice", d.number],
        ["Amount received", rand(amount)],
        ["Balance remaining", rand(balance)],
      ],
      button: { label: "View invoice", url: link(`/billing/${invoiceId}/print`) },
    });
  });
}

export function emailMilestoneReady(milestoneId: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: m } = (await admin!
      .from("milestones")
      .select("title, project_id, projects(name, contact_id)")
      .eq("id", milestoneId)
      .maybeSingle()) as { data: { title: string; project_id: string; projects: { name: string; contact_id: string } | null } | null };
    if (!m?.projects) return;
    await notifyClient(m.projects.contact_id, {
      kind: "milestone_ready",
      subject: `Ready for your approval: ${m.title}`,
      heading: `${m.title} is ready for your review`,
      paragraphs: [`The "${m.title}" milestone on ${m.projects.name} is ready. Please approve it or let us know what to change.`],
      button: { label: "Review now", url: link(`/portal/projects/${m.project_id}#m-${milestoneId}`) },
    });
  });
}

export function emailStaffReplied(requestId: string, body: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: r } = await admin!.from("requests").select("title, contact_id").eq("id", requestId).maybeSingle();
    if (!r) return;
    await notifyClient(r.contact_id, {
      kind: "request_reply",
      subject: `Re: ${r.title}`,
      heading: `New reply on "${r.title}"`,
      paragraphs: ["We've replied to your request:"],
      quote: body.slice(0, 2000),
      button: { label: "View and reply", url: link(`/portal/requests/${requestId}`) },
    });
  });
}

export function emailContractSent(contractId: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: c } = await admin!.from("contracts").select("title, contact_id").eq("id", contractId).maybeSingle();
    if (!c) return;
    await notifyClient(c.contact_id, {
      kind: "contract_sent",
      subject: `Please review: ${c.title}`,
      heading: "Your contract is ready",
      paragraphs: [`Please read "${c.title}" and accept it in your client portal.`],
      button: { label: "Review contract", url: link(`/portal/contracts/${contractId}`) },
    });
  });
}

/** Sends login details to the new login's email. Returns the result, with the reason if it wasn't sent. */
export async function emailPortalLogin(contactId: string, email: string, password: string): Promise<EmailResult> {
  try {
    // Sent only to the new login's address (never to other people at the same client)
    return await sendDirect(
      email,
      contactId,
      {
        kind: "portal_login",
        subject: "Your Sekwaticode client portal login",
        heading: "Your client portal is ready",
        paragraphs: [
          "You can now follow your project, share files, send requests and see invoices in one place.",
          "Please change your password after you log in (Account page).",
        ],
        details: [
          ["Email", email],
          ["Temporary password", password],
        ],
        button: { label: "Log in", url: link("/portal/login") },
      }
    );
  } catch (e) {
    console.error("[email event]", e);
    return { status: "failed", error: e instanceof Error ? e.message : "Unknown error" };
  }
}

// ---------- To staff ----------

export function emailNewRequest(requestId: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: r } = (await admin!
      .from("requests")
      .select("title, description, type, priority, contact_id, contacts(name)")
      .eq("id", requestId)
      .maybeSingle()) as {
      data: { title: string; description: string; type: string; priority: string; contact_id: string; contacts: { name: string } | null } | null;
    };
    if (!r) return;
    await notifyStaff({
      kind: "request_new",
      contactId: r.contact_id,
      subject: `${r.priority === "high" ? "URGENT " : ""}New ${r.type} request from ${r.contacts?.name ?? "a client"}: ${r.title}`,
      heading: `New ${r.type} request`,
      paragraphs: [`${r.contacts?.name ?? "A client"} sent "${r.title}".`],
      quote: r.description.slice(0, 2000),
      button: { label: "Open request", url: link(`/admin/requests/${requestId}`) },
    });
  });
}

export function emailClientComment(requestId: string, body: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: r } = (await admin!
      .from("requests")
      .select("title, contact_id, contacts(name)")
      .eq("id", requestId)
      .maybeSingle()) as { data: { title: string; contact_id: string; contacts: { name: string } | null } | null };
    if (!r) return;
    await notifyStaff({
      kind: "request_comment",
      contactId: r.contact_id,
      subject: `${r.contacts?.name ?? "Client"} replied: ${r.title}`,
      heading: `New message on "${r.title}"`,
      paragraphs: [`${r.contacts?.name ?? "The client"} wrote:`],
      quote: body.slice(0, 2000),
      button: { label: "Reply", url: link(`/admin/requests/${requestId}`) },
    });
  });
}

export function emailMilestoneResponse(milestoneId: string, approved: boolean, feedback: string | null) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: m } = (await admin!
      .from("milestones")
      .select("title, project_id, projects(name, contact_id, contacts(name))")
      .eq("id", milestoneId)
      .maybeSingle()) as {
      data: { title: string; project_id: string; projects: { name: string; contact_id: string; contacts: { name: string } | null } | null } | null;
    };
    if (!m?.projects) return;
    const who = m.projects.contacts?.name ?? "The client";
    await notifyStaff({
      kind: approved ? "milestone_approved" : "milestone_changes",
      contactId: m.projects.contact_id,
      subject: approved ? `✓ ${who} approved "${m.title}"` : `${who} requested changes on "${m.title}"`,
      heading: approved ? "Milestone approved" : "Changes requested",
      paragraphs: [`${who} ${approved ? "approved" : "requested changes on"} "${m.title}" (${m.projects.name}).`],
      quote: feedback ?? undefined,
      button: { label: "Open project", url: link(`/admin/projects/${m.project_id}`) },
    });
  });
}

export function emailContractAccepted(contractId: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: c } = await admin!
      .from("contracts")
      .select("title, signer_name, contact_id")
      .eq("id", contractId)
      .maybeSingle();
    if (!c) return;
    await notifyStaff({
      kind: "contract_accepted",
      contactId: c.contact_id,
      subject: `Contract accepted: ${c.title}`,
      heading: "Contract accepted",
      paragraphs: [`${c.signer_name ?? "The client"} accepted "${c.title}".`],
      button: { label: "View acceptance record", url: link(`/admin/contracts/${contractId}`) },
    });
  });
}

export function emailClientUpload(projectId: string, fileNames: string[]) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: p } = (await admin!
      .from("projects")
      .select("name, contact_id, contacts(name)")
      .eq("id", projectId)
      .maybeSingle()) as { data: { name: string; contact_id: string; contacts: { name: string } | null } | null };
    if (!p) return;
    await notifyStaff({
      kind: "client_upload",
      contactId: p.contact_id,
      subject: `${p.contacts?.name ?? "Client"} uploaded ${fileNames.length === 1 ? "a file" : `${fileNames.length} files`} to ${p.name}`,
      heading: "New files from your client",
      paragraphs: [`${p.contacts?.name ?? "The client"} uploaded to ${p.name}:`],
      quote: fileNames.slice(0, 20).join("\n"),
      button: { label: "Open project", url: link(`/admin/projects/${projectId}`) },
    });
  });
}

export function emailAutoProject(projectId: string, invoiceNumber: string) {
  return safely(async () => {
    const admin = createAdminClient();
    const { data: p } = (await admin!
      .from("projects")
      .select("name, contact_id, contacts(name)")
      .eq("id", projectId)
      .maybeSingle()) as { data: { name: string; contact_id: string; contacts: { name: string } | null } | null };
    if (!p) return;
    await notifyStaff({
      kind: "auto_project",
      contactId: p.contact_id,
      subject: `Project created: ${p.name}`,
      heading: "New project created after payment",
      paragraphs: [`Payment on ${invoiceNumber} started "${p.name}" for ${p.contacts?.name ?? "the client"}.`],
      button: { label: "Open project", url: link(`/admin/projects/${projectId}`) },
    });
    await notifyClient(p.contact_id, {
      kind: "project_started",
      subject: `Your project has started: ${p.name}`,
      heading: "Thanks! Your project has started",
      paragraphs: [
        "We've received your payment and set up your project. You can follow progress, upload your content and approve milestones in your client portal.",
      ],
      button: { label: "Open client portal", url: link(`/portal/projects/${projectId}`) },
    });
  });
}
