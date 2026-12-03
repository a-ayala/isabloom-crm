import { describe, expect, it } from "vitest";
import { clockTime, parseClockTime } from "./index";

describe("times of day", () => {
  it("reads H:MM and HH:MM, and nothing that isn't a time", () => {
    expect(parseClockTime("9:30")).toBe("09:30");
    expect(parseClockTime(" 14:05 ")).toBe("14:05");
    expect(parseClockTime("24:00")).toBeNull();
    expect(parseClockTime("noon")).toBeNull();
  });

  it("takes a blank time as none, and refuses a made-up one", () => {
    expect(clockTime("")).toBeNull();
    expect(clockTime("8:00")).toBe("08:00");
    expect(() => clockTime("8.00")).toThrow("Enter the time like 14:30.");
  });
});
