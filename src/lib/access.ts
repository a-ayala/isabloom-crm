import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface AccessConfig {
  /** Zero Trust team domain, e.g. https://isabloom.cloudflareaccess.com */
  teamDomain: string;
  /** The Access application's Audience (AUD) tag. */
  audience: string;
  /** Comma-separated emails allowed in. */
  allowedEmails: string;
  /** Signing keys. Defaults to the team's published Access certs. */
  keys?: JWTVerifyGetKey;
}

export interface AccessIdentity {
  email: string;
}

const remoteKeys = new Map<string, JWTVerifyGetKey>();

/**
 * Builds a check that accepts a request only if it carries a valid Cloudflare Access
 * token for this application and an allowed email. Anything else, including missing
 * configuration, returns null (fail closed).
 */
export function createAccessVerifier(config: AccessConfig) {
  const teamDomain = config.teamDomain.trim().replace(/\/+$/, "");
  const audience = config.audience.trim();
  const allowed = new Set(
    config.allowedEmails
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
  const configured = teamDomain.startsWith("https://") && audience !== "" && allowed.size > 0;

  let keys = config.keys;
  if (!keys && configured) {
    keys = remoteKeys.get(teamDomain);
    if (!keys) {
      keys = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
      remoteKeys.set(teamDomain, keys);
    }
  }

  return async function verify(request: Request): Promise<AccessIdentity | null> {
    if (!configured || !keys) return null;
    const token = request.headers.get("Cf-Access-Jwt-Assertion");
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, keys, {
        issuer: teamDomain,
        audience,
        algorithms: ["RS256"],
      });
      const email = typeof payload["email"] === "string" ? payload["email"].toLowerCase() : "";
      return allowed.has(email) ? { email } : null;
    } catch {
      return null;
    }
  };
}

/**
 * Whether AUTH_MODE=open may turn sign-in off: only on the staging Worker (ENVIRONMENT=staging,
 * set in wrangler.jsonc) or in local development, never on live, whatever its variables say.
 */
export function isOpenMode(env: { authMode: string | undefined; environment: string | undefined; dev: boolean }): boolean {
  return env.authMode === "open" && (env.environment === "staging" || env.dev);
}

/**
 * Whether Settings offers "Load sample data" and "Delete everything": only on staging or in
 * local development. On live (or with ENVIRONMENT unset) the panel is hidden and posts are refused.
 */
export function allowsSampleData(env: { environment: string | undefined; dev: boolean }): boolean {
  return env.environment === "staging" || env.dev;
}
