import { describe, expect, it } from "vitest";
import { addDays, addMonths } from "./dates";

describe("addDays", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2030-01-31", 1)).toBe("2030-02-01");
    expect(addDays("2030-12-31", 1)).toBe("2031-01-01");
    expect(addDays("2030-03-01", -1)).toBe("2030-02-28");
  });

  it("knows leap days", () => {
    expect(addDays("2032-02-28", 1)).toBe("2032-02-29");
    expect(addDays("2032-03-01", -1)).toBe("2032-02-29");
    expect(addDays("2100-02-28", 1)).toBe("2100-03-01"); // 2100 is not a leap year
  });

  it("is not shifted by the clocks changing", () => {
    expect(addDays("2030-03-30", 1)).toBe("2030-03-31");
    expect(addDays("2030-10-26", 2)).toBe("2030-10-28");
  });
});

describe("addMonths", () => {
  it("keeps the day of the month when it exists", () => {
    expect(addMonths("2030-06-15", -1)).toBe("2030-05-15");
    expect(addMonths("2030-01-15", 1)).toBe("2030-02-15");
  });

  it("clamps to the last day of a shorter month", () => {
    expect(addMonths("2030-03-31", -1)).toBe("2030-02-28");
    expect(addMonths("2030-01-31", 1)).toBe("2030-02-28");
    expect(addMonths("2030-05-31", 1)).toBe("2030-06-30");
  });

  it("clamps to the leap day in a leap year", () => {
    expect(addMonths("2032-03-31", -1)).toBe("2032-02-29");
    expect(addMonths("2032-02-29", 12)).toBe("2033-02-28");
  });

  it("crosses year ends both ways", () => {
    expect(addMonths("2030-01-15", -1)).toBe("2029-12-15");
    expect(addMonths("2030-12-31", 2)).toBe("2031-02-28");
    expect(addMonths("2030-06-15", -18)).toBe("2028-12-15");
  });
});
