import { refuse, type QuoteLine } from "@/core";
import { posted as str } from "./fields";

/**
 * Read the Quote editor's numbered lines: l0_desc and l0_price, l1_desc and so on.
 * Blank lines are dropped; a described line needs a price.
 */
export function readQuoteLines(f: FormData): QuoteLine[] {
  const lines: QuoteLine[] = [];
  for (let i = 0; f.has(`l${i}_desc`); i++) {
    const description = str(f, `l${i}_desc`);
    const raw = str(f, `l${i}_price`);
    const v = raw.replace(/[£,\s]/g, "");
    if (!description && !v) continue;
    if (!/^\d+(\.\d{1,2})?$/.test(v)) refuse(description ? `Give "${description}" a price in pounds.` : `"${raw}" isn't an amount in pounds.`);
    lines.push({ description: description || "Item", pricePence: Math.round(Number(v) * 100) });
  }
  return lines;
}
