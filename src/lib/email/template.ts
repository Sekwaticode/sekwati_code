// Plain, mobile-friendly email layout. Inline styles because email clients ignore stylesheets.

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type EmailContent = {
  businessName: string;
  heading: string;
  /** Paragraphs of plain text. Escaped automatically. */
  paragraphs: string[];
  /** Optional key/value rows, e.g. invoice number and amount. */
  details?: [string, string][];
  /** Optional quoted block, e.g. a client's message. */
  quote?: string;
  button?: { label: string; url: string };
  footer?: string;
};

export function renderEmail(c: EmailContent): { html: string; text: string } {
  const p = (t: string) =>
    `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#1f2937">${escapeHtml(t).replace(/\n/g, "<br>")}</p>`;

  const details = c.details?.length
    ? `<table role="presentation" style="margin:4px 0 18px;border-collapse:collapse;font-size:14px">${c.details
        .map(
          ([k, v]) =>
            `<tr><td style="padding:3px 16px 3px 0;color:#6b7280">${escapeHtml(k)}</td><td style="padding:3px 0;color:#111827;font-weight:600">${escapeHtml(v)}</td></tr>`
        )
        .join("")}</table>`
    : "";

  const quote = c.quote
    ? `<div style="margin:0 0 18px;padding:12px 14px;border-left:3px solid #c7d2fe;background:#f5f7ff;font-size:14px;line-height:1.5;color:#374151">${escapeHtml(c.quote).replace(/\n/g, "<br>")}</div>`
    : "";

  const button = c.button
    ? `<p style="margin:22px 0"><a href="${escapeHtml(c.button.url)}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:14px;font-weight:600">${escapeHtml(c.button.label)}</a></p>`
    : "";

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f4f4f5">
<table role="presentation" width="100%" style="background:#f4f4f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;padding:28px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<tr><td>
<p style="margin:0 0 20px;font-size:13px;font-weight:700;letter-spacing:.02em;color:#6b7280">${escapeHtml(c.businessName)}</p>
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#111827">${escapeHtml(c.heading)}</h1>
${c.paragraphs.map(p).join("")}${details}${quote}${button}
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#9ca3af">${escapeHtml(c.footer ?? `Sent by ${c.businessName}.`)}</p>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    c.heading,
    "",
    ...c.paragraphs,
    ...(c.details?.length ? ["", ...c.details.map(([k, v]) => `${k}: ${v}`)] : []),
    ...(c.quote ? ["", c.quote.split("\n").map((l) => `> ${l}`).join("\n")] : []),
    ...(c.button ? ["", `${c.button.label}: ${c.button.url}`] : []),
    "",
    c.footer ?? `Sent by ${c.businessName}.`,
  ].join("\n");

  return { html, text };
}
