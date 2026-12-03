import { describe, expect, it } from "vitest";
import { aKind, defaultTitle } from "./kinds";

describe("defaultTitle", () => {
  it("starts with the Client's name, then the kind of work", () => {
    expect(defaultTitle("Harriet Hart", "wedding")).toBe("Harriet Hart wedding");
    expect(defaultTitle(" The Ivy ", "contract")).toBe("The Ivy contract");
    expect(defaultTitle("Sam Lee", "order")).toBe("Sam Lee one-off order");
  });
});

describe("aKind", () => {
  it("starts a sentence with the right article", () => {
    expect(aKind("event")).toBe("An event");
    expect(aKind("order")).toBe("A one-off order");
  });
});
