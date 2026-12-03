import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { renderEmail, type EmailContent } from "./template";
import { sendEmail, siteUrl } from "./send";

type Settings = {
  business_name: string;
  email: string | null;
  notify_email: string | null;
  email_clients: boolean;
};

async function getSettings(): Promise<Settings | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin
    .from("business_settings")
    .select("business_name, email, notify_email, email_clients")
    .eq("id", 1)
    .maybeSingle();
  return (data as Settings | null) ?? null;
}

/** Where a client's emails go: their portal login(s), or the contact's email if they have no login. */
export async function clientEmails(contactId: string): Promise<string[]> {
  const admin = createAdminClient();
  if (!admin) return [];
  const [{ data: logins }, { data: contact }] = await Promise.all([
    admin.from("client_users").select("email").eq("contact_id", contactId),
    admin.from("contacts").select("email").eq("id", contactId).maybeSingle(),
  ]);
  const fromLogins = (logins ?? []).map((l) => l.email).filter(Boolean) as string[];
  const all = fromLogins.length ? fromLogins : contact?.email ? [contact.email] : [];
  return Array.from(new Set(all.map((e) => e.toLowerCase())));
}

type Message = Omit<EmailContent, "businessName"> & { subject: string; kind: string };

/** Email the business owner/staff inbox (Settings → Notifications). */
export async function notifyStaff(msg: Message & { contactId?: string | null }) {
  const settings = await getSettings();
  const to = settings?.notify_email || settings?.email;
  if (!settings || !to) return;
  const { html, text } = renderEmail({ ...msg, businessName: settings.business_name, footer: "Sekwaticode admin notification." });
  await sendEmail({ to, subject: msg.subject, html, text, kind: msg.kind, contactId: msg.contactId });
}

/** Email a client, if client emails are switched on. Returns how many emails were actually sent. */
export async function notifyClient(contactId: string, msg: Message, opts: { force?: boolean } = {}) {
  const settings = await getSettings();
  if (!settings || (!settings.email_clients && !opts.force)) return 0;
  const recipients = await clientEmails(contactId);
  const { html, text } = renderEmail({ ...msg, businessName: settings.business_name });
  let sent = 0;
  for (const to of recipients) {
    const result = await sendEmail({
      to,
      subject: msg.subject,
      html,
      text,
      kind: msg.kind,
      contactId,
      replyTo: settings.notify_email || settings.email,
    });
    if (result.status === "sent") sent++;
  }
  return sent;
}

export function link(path: string) {
  return `${siteUrl()}${path}`;
}

export function rand(amount: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(amount);
}

export function day(dateISO: string | null) {
  if (!dateISO) return "";
  return new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" }).format(new Date(`${dateISO}T00:00:00`));
}
