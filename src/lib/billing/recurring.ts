type RecurringMoney = {
  items: { quantity: number; unit_price: number }[];
  vat_rate: number;
  discount: number;
  frequency: string;
};

/** Total of one invoice from a recurring schedule, including VAT. */
export function recurringTotal(r: Omit<RecurringMoney, "frequency">) {
  const subtotal = (r.items ?? []).reduce((s, it) => s + Number(it.quantity) * Number(it.unit_price), 0);
  const after = Math.max(subtotal - Number(r.discount), 0);
  return Math.round(after * (1 + Number(r.vat_rate) / 100) * 100) / 100;
}

/** The schedule's value per month (yearly ÷ 12, quarterly ÷ 3). */
export function monthlyValue(r: RecurringMoney) {
  const total = recurringTotal(r);
  return r.frequency === "yearly" ? total / 12 : r.frequency === "quarterly" ? total / 3 : total;
}
