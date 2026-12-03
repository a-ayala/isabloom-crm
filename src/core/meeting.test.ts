import { describe, expect, it } from "vitest";
import { checkInDue, newMeeting } from "./index";

describe("a meeting", () => {
  it("needs a date, and takes an optional time", () => {
    expect(newMeeting({ purpose: "initial_consultation", format: "studio", date: "2030-01-10", time: "9:30", notes: "  " })).toEqual({
      purpose: "initial_consultation",
      format: "studio",
      date: "2030-01-10",
      time: "09:30",
      notes: null,
    });
    expect(() => newMeeting({ purpose: "follow_up", format: "call", date: null, time: "", notes: null })).toThrow("Pick a date for the meeting.");
  });
});

describe("the pre-wedding check-in", () => {
  const booked = { stage: "booked" as const, lostOn: null, date: "2030-06-15" };

  it("is due from five weeks before a booked wedding until one is booked", () => {
    expect(checkInDue(booked, [], "2030-05-10")).toBe(false);
    expect(checkInDue(booked, [], "2030-05-11")).toBe(true);
    expect(checkInDue(booked, [{ purpose: "check_in" }], "2030-05-11")).toBe(false);
    expect(checkInDue(booked, [{ purpose: "follow_up" }], "2030-05-11")).toBe(true);
  });

  it("isn't due for a wedding not booked, lost, or past", () => {
    expect(checkInDue({ ...booked, stage: "proposal" }, [], "2030-06-01")).toBe(false);
    expect(checkInDue({ ...booked, lostOn: "2030-01-01" }, [], "2030-06-01")).toBe(false);
    expect(checkInDue(booked, [], "2030-06-15")).toBe(false);
    expect(checkInDue({ ...booked, date: null }, [], "2030-06-01")).toBe(false);
  });
});
