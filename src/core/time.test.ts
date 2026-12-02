import { describe, expect, it } from "vitest";
import { arrivalLabel, parseClockTime } from "./time";

describe("arrival times", () => {
  it("reads exact times in a few shapes", () => {
    expect(parseClockTime("9:30")).toBe("09:30");
    expect(parseClockTime("0930")).toBe("09:30");
    expect(parseClockTime("14:05")).toBe("14:05");
  });

  it("rejects anything that isn't a time of day", () => {
    expect(parseClockTime("")).toBeNull();
    expect(parseClockTime("24:00")).toBeNull();
    expect(parseClockTime("10:60")).toBeNull();
    expect(parseClockTime("morning")).toBeNull();
  });

  it("labels a rough time as about", () => {
    expect(arrivalLabel({ time: "10:00" })).toBe("10:00");
    expect(arrivalLabel({ time: "10:00", timeRough: true })).toBe("about 10:00");
    expect(arrivalLabel({ time: null, timeRough: true })).toBeNull();
  });
});
