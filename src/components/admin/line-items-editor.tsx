"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/crm/types";

type Row = { key: number; description: string; quantity: string; unit_price: string };
export type ItemInput = { description: string; quantity: number; unit_price: number };

let nextKey = 1;
const blankRow = (): Row => ({ key: nextKey++, description: "", quantity: "1", unit_price: "" });

/**
 * Line items with live totals. Submits three form fields:
 * `items` (JSON), `discount` and `vat_rate`.
 */
export function LineItemsEditor({
  initialItems,
  initialVat,
  initialDiscount,
}: {
  initialItems: ItemInput[];
  initialVat: number;
  initialDiscount: number;
}) {
  const [rows, setRows] = useState<Row[]>(
    initialItems.length
      ? initialItems.map((it) => ({
          key: nextKey++,
          description: it.description,
          quantity: String(it.quantity),
          unit_price: String(it.unit_price),
        }))
      : [blankRow()]
  );
  const [vat, setVat] = useState(String(initialVat));
  const [discount, setDiscount] = useState(initialDiscount ? String(initialDiscount) : "");

  const totals = useMemo(() => {
    const subtotal = rows.reduce(
      (s, r) => s + Math.round((Number(r.quantity) || 0) * (Number(r.unit_price) || 0) * 100) / 100,
      0
    );
    const afterDiscount = Math.max(subtotal - (Number(discount) || 0), 0);
    const vatAmount = Math.round(afterDiscount * (Number(vat) || 0)) / 100;
    return { subtotal, vatAmount, total: afterDiscount + vatAmount };
  }, [rows, vat, discount]);

  const update = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const itemsJson = JSON.stringify(
    rows.map((r) => ({ description: r.description, quantity: r.quantity, unit_price: r.unit_price }))
  );

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-4 tablet:p-6">
      <input type="hidden" name="items" value={itemsJson} />
      <h2 className="font-medium">Line items</h2>
      <div className="mt-4 space-y-3">
        <div className="hidden grid-cols-[1fr_90px_130px_110px_36px] gap-2 text-xs font-medium text-neutral-500 tablet:grid">
          <span>Description</span>
          <span>Qty</span>
          <span>Unit price (R)</span>
          <span className="text-right">Amount</span>
          <span />
        </div>
        {rows.map((r) => {
          const amount = (Number(r.quantity) || 0) * (Number(r.unit_price) || 0);
          return (
            <div
              key={r.key}
              className="grid grid-cols-[1fr_36px] gap-2 rounded-lg border border-neutral-100 p-2 tablet:grid-cols-[1fr_90px_130px_110px_36px] tablet:border-0 tablet:p-0"
            >
              <Textarea
                rows={1}
                aria-label="Description"
                placeholder="e.g. 5-page business website"
                value={r.description}
                onChange={(e) => update(r.key, { description: e.target.value })}
                className="min-h-10 resize-y"
              />
              <button
                type="button"
                onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [blankRow()]))}
                className="row-start-1 flex h-10 items-center justify-center rounded text-neutral-400 hover:bg-red-50 hover:text-red-600 tablet:col-start-5"
                aria-label="Remove line"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <div className="col-span-2 grid grid-cols-3 gap-2 tablet:contents">
                <Input
                  aria-label="Quantity"
                  inputMode="decimal"
                  value={r.quantity}
                  onChange={(e) => update(r.key, { quantity: e.target.value })}
                  className="tablet:col-start-2 tablet:row-start-1"
                />
                <Input
                  aria-label="Unit price"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={r.unit_price}
                  onChange={(e) => update(r.key, { unit_price: e.target.value })}
                  className="tablet:col-start-3 tablet:row-start-1"
                />
                <span className="flex h-10 items-center justify-end text-sm tabular-nums tablet:col-start-4 tablet:row-start-1">
                  {formatMoney(amount)}
                </span>
              </div>
            </div>
          );
        })}
        <Button type="button" variant="outline" size="sm" onClick={() => setRows((rs) => [...rs, blankRow()])}>
          <Plus className="mr-1 h-4 w-4" aria-hidden /> Add line
        </Button>
      </div>

      <div className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-neutral-500">Subtotal</span>
          <span className="tabular-nums">{formatMoney(totals.subtotal)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="discount" className="text-neutral-500">
            Discount (R)
          </label>
          <Input
            id="discount"
            name="discount"
            inputMode="decimal"
            placeholder="0"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            className="h-8 w-28 text-right"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="vat_rate" className="text-neutral-500">
            VAT (%)
          </label>
          <Input
            id="vat_rate"
            name="vat_rate"
            inputMode="decimal"
            value={vat}
            onChange={(e) => setVat(e.target.value)}
            className="h-8 w-28 text-right"
          />
        </div>
        {totals.vatAmount > 0 && (
          <div className="flex justify-between">
            <span className="text-neutral-500">VAT</span>
            <span className="tabular-nums">{formatMoney(totals.vatAmount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatMoney(totals.total)}</span>
        </div>
      </div>
    </section>
  );
}
