import { env } from "cloudflare:workers";
import { d1Store } from "@/adapters/d1";
import type { Store } from "@/app";

/** This Worker's store: its D1 database, behind the port the use cases read and write through. */
export const store = (): Store => d1Store(env.DB);
