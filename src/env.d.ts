/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The signed-in Florist, set by the Access check in middleware. */
    user: { email: string };
  }
}
