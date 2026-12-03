import { beforeAll, describe, expect, it } from "vitest";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWK } from "jose";
import { allowsSampleData, createAccessVerifier, isOpenMode } from "./access";

const TEAM = "https://isabloom.cloudflareaccess.com";
const AUD = "aud-tag-123";
let privateKey: CryptoKey;
let jwk: JWK;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  privateKey = pair.privateKey;
  jwk = { ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "RS256" };
});

const token = (claims: { email?: string; aud?: string; iss?: string; exp?: string } = {}) =>
  new SignJWT({ email: claims.email ?? "florist@isabloom.example" })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(claims.iss ?? TEAM)
    .setAudience(claims.aud ?? AUD)
    .setIssuedAt()
    .setExpirationTime(claims.exp ?? "5m")
    .sign(privateKey);

const request = (jwt?: string) =>
  new Request("https://crm.isabloom.example/", jwt ? { headers: { "Cf-Access-Jwt-Assertion": jwt } } : {});

const verifier = (overrides: Partial<Parameters<typeof createAccessVerifier>[0]> = {}) =>
  createAccessVerifier({
    teamDomain: TEAM,
    audience: AUD,
    allowedEmails: "florist@isabloom.example",
    keys: createLocalJWKSet({ keys: [jwk] }),
    ...overrides,
  });

describe("Cloudflare Access check", () => {
  it("lets in a signed token for an allowed email", async () => {
    expect(await verifier()(request(await token()))).toEqual({ email: "florist@isabloom.example" });
  });

  it("turns away a request with no token", async () => {
    expect(await verifier()(request())).toBeNull();
  });

  it("turns away a token for another Access application", async () => {
    expect(await verifier()(request(await token({ aud: "someone-else" })))).toBeNull();
  });

  it("turns away an expired token", async () => {
    expect(await verifier()(request(await token({ exp: "-1m" })))).toBeNull();
  });

  it("turns away an email that is not on the allow-list", async () => {
    expect(await verifier()(request(await token({ email: "stranger@example.com" })))).toBeNull();
  });

  it("turns everyone away when Access is not configured", async () => {
    expect(await verifier({ audience: "" })(request(await token()))).toBeNull();
    expect(await verifier({ allowedEmails: "" })(request(await token()))).toBeNull();
  });
});

describe("open mode", () => {
  it("turns sign-in off only on staging, and only when AUTH_MODE is exactly open", () => {
    expect(isOpenMode({ authMode: "open", environment: "staging" })).toBe(true);
    expect(isOpenMode({ authMode: undefined, environment: "staging" })).toBe(false);
    expect(isOpenMode({ authMode: "OPEN", environment: "staging" })).toBe(false);
  });

  it("is never honoured on live, or when the Worker doesn't say which it is", () => {
    expect(isOpenMode({ authMode: "open", environment: "live" })).toBe(false);
    expect(isOpenMode({ authMode: "open", environment: undefined })).toBe(false);
  });
});

describe("sample data", () => {
  it("can be loaded or wiped only on staging, or in local development, never on live", () => {
    expect(allowsSampleData({ environment: "staging", dev: false })).toBe(true);
    expect(allowsSampleData({ environment: "live", dev: true })).toBe(true);
    expect(allowsSampleData({ environment: "live", dev: false })).toBe(false);
    expect(allowsSampleData({ environment: undefined, dev: false })).toBe(false);
  });
});
