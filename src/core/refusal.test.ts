import { describe, expect, it } from "vitest";
import { changeInvoiceStatus, markLost, proposalTotals, Refusal, setStage } from "./index";

describe("refusals", () => {
  it("are told apart from other errors, so only they are shown to the Florist", () => {
    const done = { stage: "done" as const, lostOn: null, lostReason: null, lostNote: null };
    expect(() => setStage({ ...done, lostOn: "2026-12-01" }, "booked")).toThrow(Refusal);
    expect(() => markLost(done, { reason: "other", note: null }, "2026-12-02")).toThrow(Refusal);
    expect(() => changeInvoiceStatus({ status: "paid", issuedOn: null }, "void", "2026-12-02")).toThrow(Refusal);
    expect(() => proposalTotals({ sections: [], fees: [], depositPercent: 120 })).toThrow(Refusal);
    expect(new Refusal("A paid invoice can't be marked void.").message).toBe("A paid invoice can't be marked void.");
  });
});
