# Cloudflare Access for sign-in, verified again in the app

The app has no login screen or stored passwords. Cloudflare Zero Trust Access sits in front of the Worker and only lets the Florist's email through. The app still verifies the signed `Cf-Access-Jwt-Assertion` token on every request (issuer, audience, signature and an email allow-list) and rejects anything else, so a misconfigured Access policy or a request that reaches the Worker another way fails closed.

## Consequences

Routes that outside services call, such as the Stripe webhook, need an Access bypass policy and must verify their own signature instead. The local dev bypass is only read from `.dev.vars` and is never set in production.
