import { describe, expect, it } from "vitest";
import { changeInvoiceStatus, markLost, moveStage, proposalTotals, Refusal } from "./index";

describe("refusals", () => {
  it("are told apart from other errors, so only they are shown to the Florist", () => {
    expect(() => moveStage({ type: "order", stage: null }, "Done", "2026-12-02")).toThrow(Refusal);
    expect(() => markLost({ type: "wedding", stage: "Done" }, "other", "2026-12-02")).toThrow(Refusal);
    expect(() => changeInvoiceStatus({ status: "paid", issuedOn: null }, "void", "2026-12-02")).toThrow(Refusal);
    expect(() => proposalTotals({ sections: [], fees: [], depositPercent: 120 })).toThrow(Refusal);
    expect(new Refusal("A paid invoice can't be marked void.").message).toBe("A paid invoice can't be marked void.");
  });
});
