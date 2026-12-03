import { describe, expect, it } from "vitest";
import { faultSummary } from "./fault";

describe("a fault in the logs", () => {
  it("keeps a failed query's statement but not its values", () => {
    const e = new Error('Failed query: insert into "couples" ("names", "email") values (?, ?)\nparams: Sophie & James,sophie@example.com');
    expect(faultSummary(e)).toBe('Error: Failed query: insert into "couples" ("names", "email") values (?, ?)');
  });

  it("names anything else plainly", () => {
    expect(faultSummary(new TypeError("x is undefined"))).toBe("TypeError: x is undefined");
    expect(faultSummary("boom")).toBe("Unexpected fault");
  });
});
