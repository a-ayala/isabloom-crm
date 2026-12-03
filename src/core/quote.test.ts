import { describe, expect, it } from "vitest";
import { checkQuoteRemovable, quoteStatusChange, quoteTotal } from "./index";

const quote = { id: "q2", status: "draft" as const, sentOn: null, lines: [{ description: "Window display", pricePence: 45000 }, { description: "Delivery", pricePence: 2500 }] };

describe("quotes", () => {
  it("totals its lines", () => {
    expect(quoteTotal(quote.lines)).toBe(47500);
  });

  it("dates a quote sent the first day it reaches the client", () => {
    expect(quoteStatusChange(quote, "sent", [], "2030-01-02")).toMatchObject({ status: "sent", sentOn: "2030-01-02", accepted: false });
    expect(quoteStatusChange({ ...quote, status: "sent", sentOn: "2030-01-02" }, "accepted", [], "2030-01-09")).toMatchObject({ sentOn: "2030-01-02", accepted: true });
  });

  it("replaces the quote accepted before, when a new one is accepted", () => {
    const siblings = [{ id: "q1", status: "accepted" as const }, { id: "q3", status: "declined" as const }, quote];
    expect(quoteStatusChange(quote, "accepted", siblings, "2030-01-02").replaces).toEqual(["q1"]);
  });

  it("refuses to accept a quote with nothing to pay", () => {
    expect(() => quoteStatusChange({ ...quote, lines: [] }, "accepted", [], "2030-01-02")).toThrow("Add a priced line before accepting the quote.");
  });

  it("keeps a replaced quote replaced unless it is accepted again", () => {
    expect(() => quoteStatusChange({ ...quote, status: "replaced" }, "sent", [], "2030-01-02")).toThrow("This quote was replaced by another.");
    expect(quoteStatusChange({ ...quote, status: "replaced" }, "accepted", [], "2030-01-02").accepted).toBe(true);
  });
});

describe("checkQuoteRemovable", () => {
  it("keeps the accepted quote, which sets the price", () => {
    expect(() => checkQuoteRemovable({ status: "accepted" })).toThrow("This quote sets the price. Accept another before removing it.");
    for (const status of ["draft", "sent", "declined", "replaced"] as const) expect(() => checkQuoteRemovable({ status })).not.toThrow();
  });
});
