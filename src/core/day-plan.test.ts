import { describe, expect, it } from "vitest";
import { deliveryTime } from "./index";

describe("delivery and arrival time", () => {
  it("keeps the time as HH:MM", () => {
    expect(deliveryTime("8:00")).toBe("08:00");
  });

  it("leaves a blank time empty", () => {
    expect(deliveryTime("  ")).toBeNull();
  });

  it("refuses something that isn't a time", () => {
    expect(() => deliveryTime("early")).toThrow("Enter the time like 14:30.");
  });
});
