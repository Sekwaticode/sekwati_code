export type ItemInput = { description: string; quantity: number; unit_price: number };

/** Reads the `items` JSON field from a billing form. Returns the items or an error message. */
export function parseItems(raw: FormDataEntryValue | null): ItemInput[] | string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(raw ?? "[]"));
  } catch {
    return "Couldn't read the line items.";
  }
  if (!Array.isArray(parsed)) return "Couldn't read the line items.";
  const items: ItemInput[] = [];
  for (const row of parsed.slice(0, 100)) {
    const description = String(row?.description ?? "").trim().slice(0, 1000);
    const quantity = Number(row?.quantity);
    const unit_price = Number(row?.unit_price);
    if (!description && !unit_price) continue; // skip empty rows
    if (!description) return "Every line needs a description.";
    if (!Number.isFinite(quantity) || quantity <= 0) return `Quantity for "${description}" must be more than 0.`;
    if (!Number.isFinite(unit_price) || unit_price < 0) return `Price for "${description}" can't be negative.`;
    items.push({ description, quantity: Math.round(quantity * 100) / 100, unit_price: Math.round(unit_price * 100) / 100 });
  }
  if (items.length === 0) return "Add at least one line item.";
  return items;
}

/** Reads VAT % and discount from a billing form. */
export function parseVatDiscount(formData: FormData): { vat_rate: number; discount: number } | string {
  const vat = Number(formData.get("vat_rate") ?? 0);
  const discount = Number(formData.get("discount") || 0);
  if (!Number.isFinite(vat) || vat < 0 || vat > 100) return "VAT rate must be between 0 and 100.";
  if (!Number.isFinite(discount) || discount < 0) return "Discount can't be negative.";
  return { vat_rate: Math.round(vat * 100) / 100, discount: Math.round(discount * 100) / 100 };
}
