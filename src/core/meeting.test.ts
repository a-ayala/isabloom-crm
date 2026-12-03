import { describe, expect, it } from "vitest";
import { newMeeting } from "./index";

describe("a meeting", () => {
  it("needs a date, and takes an optional time", () => {
    expect(newMeeting({ purpose: "initial_consultation", format: "call", date: "2030-01-10", time: "9:30", notes: "  " })).toEqual({
      purpose: "initial_consultation",
      format: "call",
      date: "2030-01-10",
      time: "09:30",
      notes: null,
    });
    expect(() => newMeeting({ purpose: "follow_up", format: "call", date: null, time: "", notes: null })).toThrow("Pick a date for the meeting.");
  });
});
