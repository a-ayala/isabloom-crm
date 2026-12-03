import { env } from "cloudflare:workers";
import { allowsSampleData } from "./access";

/** Whether this Worker offers sample data: staging or local development, never live. */
export const sampleDataHere = () =>
  allowsSampleData({ environment: (env as unknown as Record<string, string | undefined>)["ENVIRONMENT"], dev: import.meta.env.DEV });
