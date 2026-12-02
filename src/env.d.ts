/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The signed-in Florist, set by the Access check in middleware. */
    user: { email: string };
    /** True when AUTH_MODE=open: anyone with the URL can use the app. */
    openAccess: boolean;
  }
}
