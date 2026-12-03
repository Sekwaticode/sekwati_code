export const DOC_KINDS = ["quote", "invoice"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export const QUOTE_STATUSES = ["draft", "sent", "accepted", "declined"] as const;
export const INVOICE_STATUSES = ["draft", "sent", "partially_paid", "paid", "void"] as const;
export type DocStatus = (typeof QUOTE_STATUSES)[number] | (typeof INVOICE_STATUSES)[number];

export const PAYMENT_METHODS = ["eft", "cash", "card", "payfast", "yoco", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  eft: "EFT / bank transfer",
  cash: "Cash",
  card: "Card",
  payfast: "PayFast",
  yoco: "Yoco",
  other: "Other",
};

export type BillingDoc = {
  id: string;
  kind: DocKind;
  number: string;
  contact_id: string;
  project_id: string | null;
  status: DocStatus;
  bill_to: string | null;
  issue_date: string;
  due_date: string | null;
  vat_rate: number;
  discount: number;
  subtotal: number;
  vat_amount: number;
  total: number;
  amount_paid: number;
  balance: number;
  notes: string | null;
  source_quote_id: string | null;
  sent_at: string | null;
  created_at: string;
};

export type LineItem = {
  id: string;
  doc_id: string;
  position: number;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
};

export type Payment = {
  id: string;
  invoice_id: string;
  amount: number;
  paid_on: string;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  created_at: string;
};

export type BusinessSettings = {
  business_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  registration_number: string | null;
  vat_registered: boolean;
  vat_number: string | null;
  vat_rate: number;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_type: string | null;
  bank_account_number: string | null;
  bank_branch_code: string | null;
  payment_terms_days: number;
  quote_valid_days: number;
  invoice_notes: string | null;
};

export const STATUS_LABELS: Record<string, string> = {
  partially_paid: "Part paid",
  sent: "Sent",
};

export function docLabel(kind: DocKind) {
  return kind === "quote" ? "Quote" : "Invoice";
}

/** Today's date (YYYY-MM-DD) in South Africa. */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());
}

export function addDaysISO(dateISO: string, days: number) {
  const d = new Date(`${dateISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isOverdue(doc: Pick<BillingDoc, "kind" | "status" | "due_date">) {
  return (
    doc.kind === "invoice" &&
    (doc.status === "sent" || doc.status === "partially_paid") &&
    !!doc.due_date &&
    doc.due_date < todayISO()
  );
}

export function isExpired(doc: Pick<BillingDoc, "kind" | "status" | "due_date">) {
  return doc.kind === "quote" && doc.status === "sent" && !!doc.due_date && doc.due_date < todayISO();
}
