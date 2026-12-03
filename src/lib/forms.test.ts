import { describe, expect, it } from "vitest";
import { isoDate, pence } from "./forms";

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

describe("reading dates from forms", () => {
  const date = (v: string) => {
    const f = new FormData();
    f.set("date", v);
    return isoDate(f, "date");
  };

  it("reads a real calendar date", () => {
    expect(date("2030-02-28")).toBe("2030-02-28");
    expect(date("2028-02-29")).toBe("2028-02-29");
  });

  it("refuses a day the month doesn't have, and anything that isn't a date", () => {
    expect(date("2030-02-31")).toBeNull();
    expect(date("2030-02-29")).toBeNull();
    expect(date("2030-13-01")).toBeNull();
    expect(date("01/02/2030")).toBeNull();
    expect(date("")).toBeNull();
  });
});
