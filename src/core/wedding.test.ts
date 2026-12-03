import { describe, expect, it } from "vitest";
import { inWeddingFilter, isBooked, markLost, reopen, setStage, STAGES, weddingState, type Stage } from "./index";

const at = (stage: Stage, lost = false) => ({ stage, lostReason: lost ? ("over_budget" as const) : null, lostOn: lost ? "2030-01-02" : null, lostNote: null });

describe("wedding stages", () => {
  it("run Enquiry, Consultation, Proposal, Booked, Done", () => {
    expect(STAGES).toEqual(["enquiry", "consultation", "proposal", "booked", "done"]);
  });

  it("can be set to any stage by the Florist, forwards or back", () => {
    expect(setStage(at("consultation"), "done").stage).toBe("done");
    expect(setStage(at("booked"), "proposal").stage).toBe("proposal");
    expect(setStage(at("enquiry"), "consultation").stage).toBe("consultation");
  });

  it("refuses a stage that doesn't exist, and moving a lost wedding", () => {
    expect(() => setStage(at("consultation"), "enquiries" as Stage)).toThrow("That isn't a wedding stage.");
    expect(() => setStage(at("proposal", true), "booked")).toThrow("This wedding was lost. Reopen it before moving it.");
  });
});

describe("losing a wedding", () => {
  it("keeps the stage it was lost at, with an optional reason and note", () => {
    expect(markLost(at("proposal"), { reason: "over_budget", note: "Went for silk flowers" }, "2030-01-02")).toMatchObject({
      stage: "proposal",
      lostReason: "over_budget",
      lostNote: "Went for silk flowers",
      lostOn: "2030-01-02",
    });
    expect(markLost(at("consultation"), { reason: null, note: null }, "2030-01-02").lostOn).toBe("2030-01-02");
    expect(markLost(at("enquiry"), { reason: "no_reply", note: null }, "2030-01-02")).toMatchObject({ stage: "enquiry", lostReason: "no_reply" });
  });

  it("can't lose a wedding twice, or once it's done", () => {
    expect(() => markLost(at("proposal", true), { reason: null, note: null }, "2030-01-02")).toThrow("This wedding is already lost.");
    expect(() => markLost(at("done"), { reason: null, note: null }, "2030-01-02")).toThrow("A finished wedding can't be lost.");
  });

  it("reopens at the stage it was lost at", () => {
    expect(reopen(at("proposal", true))).toMatchObject({ stage: "proposal", lostOn: null, lostReason: null, lostNote: null });
    expect(() => reopen(at("proposal"))).toThrow("This wedding isn't lost.");
  });
});

describe("where a wedding stands", () => {
  it("is booked from Booked on, unless lost", () => {
    expect(isBooked(at("proposal"))).toBe(false);
    expect(isBooked(at("booked"))).toBe(true);
    expect(isBooked(at("done"))).toBe(true);
    expect(isBooked(at("booked", true))).toBe(false);
  });

  it("is its stage, or lost at a stage", () => {
    expect(weddingState(at("booked"))).toEqual({ kind: "stage", stage: "booked" });
    expect(weddingState(at("proposal", true))).toEqual({ kind: "lost", stage: "proposal", reason: "over_budget" });
  });

  it("filters to open weddings, a stage, or lost", () => {
    expect(inWeddingFilter(at("booked"), "open")).toBe(true);
    expect(inWeddingFilter(at("done"), "open")).toBe(false);
    expect(inWeddingFilter(at("booked", true), "open")).toBe(false);
    expect(inWeddingFilter(at("booked", true), "lost")).toBe(true);
    expect(inWeddingFilter(at("booked", true), "booked")).toBe(false);
    expect(inWeddingFilter(at("booked"), "booked")).toBe(true);
    expect(inWeddingFilter(at("done", false), "all")).toBe(true);
  });
});
