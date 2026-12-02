import { describe, expect, it } from "vitest";
import { arrival, pence } from "./forms";

const form = (v: string) => {
  const f = new FormData();
  f.set("amount", v);
  return f;
};

describe("reading amounts from forms", () => {
  it("turns pounds typed by hand into pence", () => {
    expect(pence(form("£1,200.50"), "amount")).toBe(120050);
    expect(pence(form("95"), "amount")).toBe(9500);
  });

  it("refuses blanks and anything that is not an amount", () => {
    expect(pence(form(""), "amount")).toBeNull();
    expect(pence(form("12.345"), "amount")).toBeNull();
    expect(pence(form("-5"), "amount")).toBeNull();
  });
});

describe("arrival", () => {
  const form = (entries: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(entries)) f.set(k, v);
    return f;
  };
  it("reads an exact or rough time, and blank clears it", () => {
    expect(arrival(form({ time: "9:30" }))).toEqual({ time: "09:30", timeRough: false });
    expect(arrival(form({ time: "14:00", timeRough: "1" }))).toEqual({ time: "14:00", timeRough: true });
    expect(arrival(form({ time: "", timeRough: "1" }))).toEqual({ time: null, timeRough: false });
  });
  it("is null for a time that isn't one", () => {
    expect(arrival(form({ time: "lunchtime" }))).toBeNull();
  });
});
