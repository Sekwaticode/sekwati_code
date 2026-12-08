// What Sekwaticode sells, and the extra fields each kind of project keeps.
// Shared by the project form, the server actions and the dashboard (no server-only imports).

export const SERVICE_TYPES = ["website", "stationery", "cms", "branding", "other"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export type DetailField = {
  key: string;
  label: string;
  kind: "text" | "number" | "list";
  placeholder?: string;
  /** For lists: tick-box choices. Without options a list is typed as comma-separated text. */
  options?: string[];
};

export const SERVICES: Record<ServiceType, { label: string; description: string; fields: DetailField[] }> = {
  website: {
    label: "Website",
    description: "Business sites, landing pages and web apps.",
    fields: [
      { key: "pages", label: "Pages", kind: "number", placeholder: "5" },
      { key: "domain", label: "Domain", kind: "text", placeholder: "acme.co.za" },
      { key: "platform", label: "Built with", kind: "text", placeholder: "Next.js" },
      { key: "features", label: "Features", kind: "list", placeholder: "Contact form, bookings, blog" },
    ],
  },
  stationery: {
    label: "Corporate stationery",
    description: "Business cards, letterheads and the rest of the print kit.",
    fields: [
      {
        key: "items",
        label: "Items",
        kind: "list",
        options: [
          "Business cards",
          "Letterheads",
          "Envelopes",
          "Compliment slips",
          "Email signature",
          "Presentation folders",
          "Invoice & quote templates",
        ],
      },
      { key: "quantity", label: "Print quantity", kind: "number", placeholder: "500" },
      { key: "finish", label: "Paper & finish", kind: "text", placeholder: "350gsm matte, spot UV" },
    ],
  },
  cms: {
    label: "CMS",
    description: "Content management set-up so the client can edit their own site.",
    fields: [
      { key: "platform", label: "CMS platform", kind: "text", placeholder: "Sanity, WordPress, Strapi…" },
      { key: "content_types", label: "Content types", kind: "list", placeholder: "Blog posts, Team, Services" },
      { key: "editors", label: "Editor accounts", kind: "number", placeholder: "2" },
      { key: "training", label: "Training", kind: "text", placeholder: "1-hour handover call" },
    ],
  },
  branding: {
    label: "Branding",
    description: "Logo and visual identity.",
    fields: [
      {
        key: "deliverables",
        label: "Deliverables",
        kind: "list",
        options: ["Logo", "Colour palette", "Typography", "Brand guide", "Social media templates"],
      },
      { key: "concepts", label: "Logo concepts", kind: "number", placeholder: "3" },
    ],
  },
  other: {
    label: "Other",
    description: "Anything else.",
    fields: [],
  },
};

export type ProjectDetails = Record<string, string | number | string[]>;

export function isServiceType(value: unknown): value is ServiceType {
  return typeof value === "string" && (SERVICE_TYPES as readonly string[]).includes(value);
}

/** Read the detail fields for `type` from a submitted project form (inputs named `detail_<key>`). */
export function parseDetails(type: ServiceType, formData: FormData): ProjectDetails {
  const details: ProjectDetails = {};
  for (const field of SERVICES[type].fields) {
    const name = `detail_${field.key}`;
    if (field.kind === "list") {
      const raw = field.options
        ? formData.getAll(name).map(String).filter((v) => field.options!.includes(v))
        : String(formData.get(name) ?? "").split(",");
      const list = raw.map((v) => v.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
      if (list.length) details[field.key] = list;
    } else if (field.kind === "number") {
      const n = Number(String(formData.get(name) ?? "").trim());
      if (Number.isFinite(n) && n > 0) details[field.key] = Math.min(Math.round(n), 1_000_000);
    } else {
      const text = String(formData.get(name) ?? "").trim().slice(0, 200);
      if (text) details[field.key] = text;
    }
  }
  return details;
}

/** Details as stored in the database, made safe to read (jsonb could hold anything). */
export function readDetails(value: unknown): ProjectDetails {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: ProjectDetails = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string" || typeof v === "number") out[k] = v;
    else if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === "string");
  }
  return out;
}

export function detailList(details: ProjectDetails, key: string): string[] {
  const v = details[key];
  return Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
}

export function detailText(details: ProjectDetails, key: string): string | null {
  const v = details[key];
  return typeof v === "string" || typeof v === "number" ? String(v) : null;
}
