import { describe, expect, it } from "vitest";
import { dayPlanTimes } from "./index";

describe("day plan times", () => {
  const none = { delivery: "", setupFrom: "", setupUntil: "", breakdown: "" };

  it("keeps each time as HH:MM", () => {
    expect(dayPlanTimes({ delivery: "8:00", setupFrom: "08:30", setupUntil: "11:30", breakdown: "23:30" })).toEqual({
      deliveryTime: "08:00",
      setupTime: "08:30",
      setupUntil: "11:30",
      breakdownTime: "23:30",
    });
  });

  it("leaves blank times empty", () => {
    expect(dayPlanTimes(none)).toEqual({ deliveryTime: null, setupTime: null, setupUntil: null, breakdownTime: null });
  });

  it("refuses something that isn't a time", () => {
    expect(() => dayPlanTimes({ ...none, delivery: "early" })).toThrow("Enter times like 14:30.");
  });

  it("refuses a set-up that finishes before it starts", () => {
    expect(() => dayPlanTimes({ ...none, setupFrom: "11:00", setupUntil: "09:00" })).toThrow("Set-up must finish after it starts.");
  });

  it("allows a set-up with only a start or only a finish", () => {
    expect(dayPlanTimes({ ...none, setupUntil: "11:30" })).toMatchObject({ setupTime: null, setupUntil: "11:30" });
  });
});
