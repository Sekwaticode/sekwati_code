import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type EmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  kind: string;
  contactId?: string | null;
  replyTo?: string | null;
};

export type EmailResult = { status: "sent" | "failed" | "skipped"; error?: string };

/** Public address of the site, used for links in emails. */
export function siteUrl() {
  const url = process.env.SITE_URL || process.env.URL || process.env.DEPLOY_PRIME_URL || "http://localhost:3000";
  return url.replace(/\/$/, "");
}

/**
 * Sends one email through Resend and records it in email_log.
 * Never throws: email problems must not break the action that triggered them.
 */
export async function sendEmail(input: EmailInput): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  let result: EmailResult;
  let providerId: string | null = null;

  if (!apiKey || !from) {
    result = { status: "skipped", error: "RESEND_API_KEY or EMAIL_FROM not set" };
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to)) {
    result = { status: "skipped", error: "Invalid recipient address" };
  } else {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
          ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (res.ok) {
        providerId = body.id ?? null;
        result = { status: "sent" };
      } else {
        result = { status: "failed", error: body.message ?? `HTTP ${res.status}` };
      }
    } catch (e) {
      result = { status: "failed", error: e instanceof Error ? e.message : "Network error" };
    }
  }

  try {
    const admin = createAdminClient();
    await admin?.from("email_log").insert({
      to_email: input.to.slice(0, 320),
      subject: input.subject.slice(0, 300),
      kind: input.kind,
      status: result.status,
      error: result.error?.slice(0, 1000) ?? null,
      provider_id: providerId,
      contact_id: input.contactId ?? null,
    });
  } catch {
    // Logging is best-effort
  }

  if (result.status === "failed") console.error(`[email] ${input.kind} to ${input.to} failed: ${result.error}`);
  return result;
}
