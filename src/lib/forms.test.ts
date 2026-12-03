import { describe, expect, it } from "vitest";
import { pence } from "./forms";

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
