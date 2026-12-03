import { describe, expect, it } from "vitest";
import { pkcePair, sealCanvaToken, unsealCanvaToken } from "./canva-connect";

describe("Canva tokens at rest", () => {
  it("are encrypted with the client secret, and read back only with it", async () => {
    const sealed = await sealCanvaToken("cnvca-secret", "the-token");
    expect(sealed).not.toContain("the-token");
    expect(await unsealCanvaToken("cnvca-secret", sealed)).toBe("the-token");
    expect(await unsealCanvaToken("another-secret", sealed)).toBeNull();
  });

  it("are sealed differently each time", async () => {
    expect(await sealCanvaToken("s", "t")).not.toBe(await sealCanvaToken("s", "t"));
  });

  it("can't be read when stored unsealed or tampered with", async () => {
    expect(await unsealCanvaToken("s", "the-token")).toBeNull();
    const sealed = await sealCanvaToken("s", "t");
    expect(await unsealCanvaToken("s", `${sealed.slice(0, -2)}AA`)).toBeNull();
  });
});

describe("the PKCE pair", () => {
  it("is a long random verifier and its SHA-256 challenge, both URL-safe", async () => {
    const { verifier, challenge } = await pkcePair();
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
