import { describe, expect, it } from "vitest";
import { z } from "astro/zod";
import { choice, date, optional, optionalDate, pounds, required, text } from "./fields";

const read = <S extends z.ZodType>(schema: S, value: unknown) => {
  const r = schema.safeParse(value);
  return r.success ? { value: r.data } : { refused: r.error.issues[0]!.message };
};

describe("reading posted text", () => {
  it("trims it, and reads a blank or missing field as empty", () => {
    expect(read(text(), "  Ada  ")).toEqual({ value: "Ada" });
    expect(read(text(), null)).toEqual({ value: "" });
    expect(read(optional(), "   ")).toEqual({ value: null });
  });

  it("refuses a required field left blank, in the Florist's words", () => {
    expect(read(required("Give the client a name."), " ")).toEqual({ refused: "Give the client a name." });
    expect(read(required("Give the client a name."), null)).toEqual({ refused: "Give the client a name." });
  });
});

describe("reading amounts", () => {
  it("turns pounds typed by hand into pence", () => {
    expect(read(pounds(), "£1,200.50")).toEqual({ value: 120050 });
    expect(read(pounds(), "95")).toEqual({ value: 9500 });
  });

  it("reads a blank as none, unless the amount is required", () => {
    expect(read(pounds(), "")).toEqual({ value: null });
    expect(read(pounds("Enter the amount."), "")).toEqual({ refused: "Enter the amount." });
  });

  it("refuses anything that is not an amount", () => {
    expect(read(pounds(), "12.345")).toEqual({ refused: "Enter an amount in pounds, like 1200 or 1,200.50." });
    expect(read(pounds(), "-5")).toEqual({ refused: "Enter an amount in pounds, like 1200 or 1,200.50." });
  });
});

describe("reading dates", () => {
  it("reads a real calendar date", () => {
    expect(read(date("Pick a date."), "2030-02-28")).toEqual({ value: "2030-02-28" });
    expect(read(date("Pick a date."), "2028-02-29")).toEqual({ value: "2028-02-29" });
  });

  it("refuses a day the month doesn't have, and anything that isn't a date", () => {
    for (const bad of ["2030-02-31", "2030-02-29", "2030-13-01", "01/02/2030", ""]) {
      expect(read(date("Pick a date."), bad)).toEqual({ refused: "Pick a date." });
    }
    expect(read(optionalDate(), "2030-02-31")).toEqual({ refused: "Pick a real date." });
    expect(read(optionalDate(), "")).toEqual({ value: null });
  });
});

describe("reading a choice", () => {
  it("takes one of the options, and refuses or falls back on anything else", () => {
    expect(read(choice(["1", "2", "4"], "Choose how often."), "2")).toEqual({ value: "2" });
    expect(read(choice(["1", "2", "4"], "Choose how often."), "3")).toEqual({ refused: "Choose how often." });
    expect(read(choice(["in_person", "video"], { fallback: "video" }), "")).toEqual({ value: "video" });
  });
});
