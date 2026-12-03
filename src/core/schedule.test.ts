import { describe, expect, it } from "vitest";
import { checkSchedule, checkVisitMove, checkVisitSkip, contractVisits, visitDates } from "./index";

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

describe("moved visits", () => {
  const schedule = { startDate: "2026-09-03", everyDays: 14, moves: [{ from: "2026-09-17", to: "2026-09-21" }] };

  it("puts a moved visit on its new date, keeping the rest of the schedule", () => {
    expect(visitDates(schedule, { from: "2026-09-01", to: "2026-10-05" })).toEqual(["2026-09-03", "2026-09-21", "2026-10-01"]);
  });

  it("follows a visit moved into the range from outside it, and ignores moves of dates the schedule never produced", () => {
    const s = { ...schedule, moves: [{ from: "2026-09-03", to: "2026-08-31" }, { from: "2026-09-04", to: "2026-09-05" }] };
    expect(visitDates(s, { from: "2026-08-25", to: "2026-09-10" })).toEqual(["2026-08-31"]);
  });
});

describe("schedule rules", () => {
  it("refuses a schedule that isn't a whole number of days apart, instead of looping forever", () => {
    const range = { from: "2026-09-01", to: "2026-10-31" };
    expect(() => visitDates({ startDate: "2026-09-03", everyDays: -7 }, range)).toThrow();
    expect(() => visitDates({ startDate: "2026-09-03", everyDays: 0 }, range)).toThrow();
    expect(() => visitDates({ startDate: "2026-09-03", everyDays: 10.5 }, range)).toThrow();
  });

  it("refuses a contract that ends before its first visit", () => {
    expect(() => checkSchedule({ startDate: "2026-09-03", everyDays: 14, endDate: "2026-09-02" })).toThrow("The contract can't end before its first visit.");
    expect(() => checkSchedule({ startDate: "2026-09-03", everyDays: 14, endDate: "2026-09-03" })).not.toThrow();
    expect(() => checkSchedule({ startDate: "2026-09-03", everyDays: 14 })).not.toThrow();
  });
});

describe("moving and skipping a visit", () => {
  const schedule = {
    startDate: "2026-09-03",
    everyDays: 14,
    pauses: [{ from: "2026-10-10", to: "2026-10-20" }],
    moves: [{ from: "2026-09-17", to: "2026-09-21" }],
  };

  it("moves a scheduled visit to a free day", () => {
    expect(() => checkVisitMove(schedule, [], "2026-10-01", "2026-10-02")).not.toThrow();
    expect(() => checkVisitMove(schedule, [], "2026-10-01", "2026-10-01")).not.toThrow();
  });

  it("refuses a day that already has a visit, moved or scheduled", () => {
    expect(() => checkVisitMove(schedule, [], "2026-10-01", "2026-10-29")).toThrow("There's already a visit on that day.");
    expect(() => checkVisitMove(schedule, [], "2026-10-01", "2026-09-21")).toThrow("There's already a visit on that day.");
  });

  it("allows a day whose visit was skipped, and refuses a day in a pause", () => {
    expect(() => checkVisitMove(schedule, ["2026-10-29"], "2026-10-01", "2026-10-29")).not.toThrow();
    expect(() => checkVisitMove(schedule, [], "2026-10-01", "2026-10-12")).toThrow("That day is in a pause.");
  });

  it("refuses to move or skip a date the schedule never produced, or to skip a visit in a pause", () => {
    expect(() => checkVisitMove(schedule, [], "2026-10-02", "2026-10-03")).toThrow("That isn't a scheduled visit.");
    expect(() => checkVisitSkip(schedule, [], "2026-10-02")).toThrow("That isn't a scheduled visit.");
    expect(() => checkVisitSkip(schedule, [], "2026-10-15")).toThrow("That visit is in a pause.");
    expect(() => checkVisitSkip(schedule, [], "2026-10-01")).not.toThrow();
  });

  it("always lets a skipped visit be brought back", () => {
    expect(() => checkVisitSkip(schedule, ["2026-10-15"], "2026-10-15")).not.toThrow();
  });
});

describe("a contract's visits panel", () => {
  const schedule = {
    startDate: "2026-09-03",
    everyDays: 14,
    pauses: [{ from: "2026-10-10", to: "2026-10-20" }],
    moves: [{ from: "2026-09-17", to: "2026-09-21" }],
  };

  it("shows three visits before today and the next ones, each with what can be done to it", () => {
    expect(contractVisits(schedule, ["2026-10-29"], "2026-10-02")).toEqual([
      { date: "2026-09-03", state: "done", canSkip: true, canMove: false },
      { date: "2026-09-21", state: "done", movedFrom: "2026-09-17", canSkip: false, canMove: false },
      { date: "2026-10-01", state: "done", canSkip: true, canMove: false },
      { date: "2026-10-15", state: "paused", canSkip: false, canMove: true },
      { date: "2026-10-29", state: "skipped", canSkip: true, canMove: false },
      { date: "2026-11-12", state: "upcoming", canSkip: true, canMove: true },
      { date: "2026-11-26", state: "upcoming", canSkip: true, canMove: true },
      { date: "2026-12-10", state: "upcoming", canSkip: true, canMove: true },
      { date: "2026-12-24", state: "upcoming", canSkip: true, canMove: true },
    ]);
  });

  it("shows the last visits of a contract that has ended", () => {
    const ended = { startDate: "2026-01-01", everyDays: 7, endDate: "2026-04-30" };
    const shown = contractVisits(ended, [], "2026-12-02");
    expect(shown.map((v) => v.date)).toEqual([
      "2026-03-05", "2026-03-12", "2026-03-19", "2026-03-26", "2026-04-02", "2026-04-09", "2026-04-16", "2026-04-23", "2026-04-30",
    ]);
    expect(shown.every((v) => v.state === "done" && !v.canMove)).toBe(true);
  });

  it("shows the first visits of a contract that starts later", () => {
    const later = { startDate: "2027-01-07", everyDays: 28 };
    expect(contractVisits(later, [], "2026-12-02").slice(0, 2)).toEqual([
      { date: "2027-01-07", state: "upcoming", canSkip: true, canMove: true },
      { date: "2027-02-04", state: "upcoming", canSkip: true, canMove: true },
    ]);
  });
});
