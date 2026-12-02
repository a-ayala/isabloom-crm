import { describe, expect, it } from "vitest";
import { visitDates } from "./index";

describe("contract schedule", () => {
  it("lists every visit date in a range for a fortnightly contract", () => {
    const schedule = { startDate: "2026-09-03", everyDays: 14 };
    expect(visitDates(schedule, { from: "2026-09-01", to: "2026-10-31" })).toEqual([
      "2026-09-03",
      "2026-09-17",
      "2026-10-01",
      "2026-10-15",
      "2026-10-29",
    ]);
  });
});

describe("contract schedule exceptions", () => {
  it("leaves out skipped visits", () => {
    const schedule = { startDate: "2026-09-03", everyDays: 14 };
    expect(
      visitDates(schedule, { from: "2026-09-01", to: "2026-10-05" }, ["2026-09-17"]),
    ).toEqual(["2026-09-03", "2026-10-01"]);
  });

  it("stops at the contract's end date", () => {
    const schedule = { startDate: "2026-09-03", everyDays: 14, endDate: "2026-09-30" };
    expect(visitDates(schedule, { from: "2026-09-01", to: "2026-12-31" })).toEqual([
      "2026-09-03",
      "2026-09-17",
    ]);
  });
});

describe("contract pauses", () => {
  it("leaves out visits inside a pause and picks up again after it", () => {
    const schedule = { startDate: "2026-09-03", everyDays: 14, pauses: [{ from: "2026-09-10", to: "2026-10-05" }] };
    expect(visitDates(schedule, { from: "2026-09-01", to: "2026-10-31" })).toEqual(["2026-09-03", "2026-10-15", "2026-10-29"]);
  });

  it("treats a pause with no end as paused until further notice", () => {
    const schedule = { startDate: "2026-09-03", everyDays: 14, pauses: [{ from: "2026-09-10" }] };
    expect(visitDates(schedule, { from: "2026-09-01", to: "2026-12-31" })).toEqual(["2026-09-03"]);
  });
});
