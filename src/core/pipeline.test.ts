import { describe, expect, it } from "vitest";
import { initialStage, inJobFilter, isBooked, jobFilters, markLost, moveStage, pipelineFor, readyToInvoice, reopen } from "./index";

describe("pipelines", () => {
  it("takes a wedding from enquiry through consultation, proposal and final details to done", () => {
    expect(pipelineFor("wedding")).toEqual(["Enquiry", "Consultation", "Proposal", "Deposit taken & booked", "Final details", "Done"]);
  });

  it("gives events a light pipeline and one-off orders none", () => {
    expect(pipelineFor("event")).toEqual(["Enquiry", "Quoted", "Booked", "Done"]);
    expect(initialStage("order")).toBeNull();
  });

  it("starts a new contract at enquiry", () => {
    expect(initialStage("contract")).toBe("Enquiry");
    expect(pipelineFor("contract")).toEqual(["Enquiry", "Quoted", "Active", "Ended"]);
  });

  it("moves a job to any stage in its own pipeline, including back to consultation to refine a proposal", () => {
    expect(moveStage({ type: "wedding", stage: "Proposal" }, "Consultation", "2026-12-02")).toEqual({ type: "wedding", stage: "Consultation" });
  });

  it("refuses a stage from another pipeline, or any stage for a job type without one", () => {
    expect(() => moveStage({ type: "wedding", stage: "Enquiry" }, "Active", "2026-12-02")).toThrow(/not a wedding stage/);
    expect(() => moveStage({ type: "order", stage: null }, "Done", "2026-12-02")).toThrow(/no pipeline/);
  });
});

describe("lost jobs", () => {
  it("is an outcome from any open stage, keeping the stage it was lost at", () => {
    const lost = markLost({ type: "wedding" as const, stage: "Proposal" }, "budget", "2026-12-02");
    expect(lost).toEqual({ type: "wedding", stage: "Proposal", lostReason: "budget", lostOn: "2026-12-02" });
  });

  it("can't lose a finished job or move a lost one until it is reopened", () => {
    expect(() => markLost({ type: "wedding", stage: "Done" }, "other", "2026-12-02")).toThrow(/finished/);
    const lost = markLost({ type: "event" as const, stage: "Quoted" }, "no_reply", "2026-12-02");
    expect(() => moveStage(lost, "Booked", "2026-12-02")).toThrow(/Reopen/);
    expect(moveStage(reopen(lost), "Booked", "2026-12-02").stage).toBe("Booked");
  });
});

describe("booked", () => {
  it("counts a wedding as booked from the deposit stage on, and never once lost", () => {
    expect(isBooked({ type: "wedding", stage: "Proposal" })).toBe(false);
    expect(isBooked({ type: "wedding", stage: "Deposit taken & booked" })).toBe(true);
    expect(isBooked({ type: "wedding", stage: "Final details" })).toBe(true);
    expect(isBooked({ type: "wedding", stage: "Final details", lostReason: "other" })).toBe(false);
  });

  it("counts events from booked, active contracts, and one-off orders always", () => {
    expect(isBooked({ type: "event", stage: "Quoted" })).toBe(false);
    expect(isBooked({ type: "event", stage: "Booked" })).toBe(true);
    expect(isBooked({ type: "contract", stage: "Ended" })).toBe(false);
    expect(isBooked({ type: "order", stage: null })).toBe(true);
  });
});

describe("jobs list filters", () => {
  it("offers open, each stage and lost for a job type with a pipeline, and upcoming or done for one-off orders", () => {
    expect(jobFilters("event")).toEqual(["all", "open", "Enquiry", "Quoted", "Booked", "Done", "lost"]);
    expect(jobFilters("order")).toEqual(["all", "upcoming", "done"]);
    expect(jobFilters(null)).toEqual(["all", "open", "lost"]);
  });

  it("counts a job as open until it is lost or reaches its last stage", () => {
    const t = "2026-12-02";
    expect(inJobFilter({ type: "wedding", stage: "Proposal" }, "open", t)).toBe(true);
    expect(inJobFilter({ type: "wedding", stage: "Done" }, "open", t)).toBe(false);
    expect(inJobFilter({ type: "wedding", stage: "Proposal", lostReason: "budget" }, "open", t)).toBe(false);
    expect(inJobFilter({ type: "wedding", stage: "Proposal", lostReason: "budget" }, "Proposal", t)).toBe(false);
    expect(inJobFilter({ type: "wedding", stage: "Proposal", lostReason: "budget" }, "lost", t)).toBe(true);
    expect(inJobFilter({ type: "order", stage: null, date: "2026-12-05" }, "open", t)).toBe(true);
    expect(inJobFilter({ type: "order", stage: null, date: "2026-12-01" }, "done", t)).toBe(true);
  });
});

describe("ending a contract", () => {
  const contract = { type: "contract" as const, stage: "Active", endDate: null };
  const terms = (endDate: string | null) => ({
    schedule: { startDate: "2026-09-03", everyDays: 14, endDate },
    skipped: [],
    perVisitPence: 9500,
    billing: "per_visit" as const,
  });

  it("stops offering visits once a contract has ended", () => {
    const ended = moveStage(contract, "Ended", "2026-10-02");
    expect(ended.endDate).toBe("2026-10-02");
    expect(readyToInvoice(terms(ended.endDate), [], "2026-12-02").map((r) => r.kind === "visit" && r.visitDate)).toEqual([
      "2026-09-03",
      "2026-09-17",
      "2026-10-01",
    ]);
  });

  it("keeps an end date the Florist already set", () => {
    expect(moveStage({ ...contract, endDate: "2026-11-26" }, "Ended", "2026-10-02").endDate).toBe("2026-11-26");
  });
});
