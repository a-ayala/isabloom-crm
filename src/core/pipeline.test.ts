import { describe, expect, it } from "vitest";
import { initialStage, moveStage, pipelineFor } from "./index";

describe("pipelines", () => {
  it("gives weddings their own stages, ending in done or lost", () => {
    expect(pipelineFor("wedding")).toEqual(["Enquiry", "Proposal", "Deposit taken & booked", "Done", "Lost"]);
  });

  it("gives events and one-off orders no pipeline", () => {
    expect(pipelineFor("event")).toBeNull();
    expect(initialStage("order")).toBeNull();
  });

  it("starts a new contract at the first stage of its pipeline", () => {
    expect(initialStage("contract")).toBe("Proposal");
  });

  it("moves a job to any stage in its own pipeline", () => {
    expect(moveStage({ type: "wedding", stage: "Enquiry" }, "Deposit taken & booked")).toEqual({
      type: "wedding",
      stage: "Deposit taken & booked",
    });
  });

  it("refuses a stage from another pipeline, or any stage for a job type without one", () => {
    expect(() => moveStage({ type: "wedding", stage: "Enquiry" }, "Active")).toThrow(/not a wedding stage/);
    expect(() => moveStage({ type: "event", stage: null }, "Done")).toThrow(/no pipeline/);
  });
});
