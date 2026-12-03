import { describe, expect, it } from "vitest";
import { changeInvoiceStatus, linkUrl, moveCouple, proposalTotals, Refusal, type Folder } from "./index";

describe("refusals", () => {
  it("are told apart from other errors, so only they are shown to the Florist", () => {
    expect(() => moveCouple({ folder: "done", lostReason: null, lostNote: null }, "drawer" as Folder)).toThrow(Refusal);
    expect(() => linkUrl("")).toThrow(Refusal);
    expect(() => changeInvoiceStatus({ status: "paid", issuedOn: null }, "void", "2026-12-02")).toThrow(Refusal);
    expect(() => proposalTotals({ sections: [], fees: [], depositPercent: 120 })).toThrow(Refusal);
    expect(new Refusal("A paid invoice can't be marked void.").message).toBe("A paid invoice can't be marked void.");
  });
});
