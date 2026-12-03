import { describe, expect, it } from "vitest";
import { readQuoteLines } from "./quote-form";

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
};

describe("reading a quote's lines", () => {
  it("keeps described, priced lines in pence and drops blank ones", () => {
    expect(readQuoteLines(form({ l0_desc: "Window display", l0_price: "£450", l1_desc: "", l1_price: "", l2_desc: "Delivery", l2_price: "25.50" }))).toEqual([
      { description: "Window display", pricePence: 45000 },
      { description: "Delivery", pricePence: 2550 },
    ]);
  });

  it("refuses a described line without a price", () => {
    expect(() => readQuoteLines(form({ l0_desc: "Window display", l0_price: "" }))).toThrow('Give "Window display" a price in pounds.');
  });
});
