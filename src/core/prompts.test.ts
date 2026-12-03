import { describe, expect, it } from "vitest";
import { stagePrompt, type Stage } from "./index";

const w = (stage: Stage, date: string | null = "2030-06-15", lost = false) => ({ stage, date, lostOn: lost ? "2030-01-01" : null });

describe("prompts to move a wedding on", () => {
  it("asks to move to Proposal once the proposal is sent", () => {
    expect(stagePrompt("proposal_sent", w("consultation"), "2030-01-01")).toEqual({ after: "proposal_sent", to: "proposal" });
  });

  it("asks to move to Booked once the deposit is paid", () => {
    expect(stagePrompt("deposit_paid", w("proposal"), "2030-01-01")).toEqual({ after: "deposit_paid", to: "booked" });
    expect(stagePrompt("deposit_paid", w("consultation"), "2030-01-01")).toEqual({ after: "deposit_paid", to: "booked" });
  });

  it("asks to move to Done once the final balance is paid and the day has passed", () => {
    expect(stagePrompt("final_paid", w("booked", "2030-06-15"), "2030-06-16")).toEqual({ after: "final_paid", to: "done" });
    expect(stagePrompt("final_paid", w("booked", "2030-06-15"), "2030-05-15")).toBeNull();
  });

  it("doesn't ask to move back, to stay put, or about a lost wedding", () => {
    expect(stagePrompt("proposal_sent", w("booked"), "2030-01-01")).toBeNull();
    expect(stagePrompt("deposit_paid", w("booked"), "2030-01-01")).toBeNull();
    expect(stagePrompt("deposit_paid", w("proposal", "2030-06-15", true), "2030-01-01")).toBeNull();
  });
});
