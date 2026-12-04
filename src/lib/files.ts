import { env } from "cloudflare:workers";
import { r2Files } from "@/adapters/r2-files";
import type { Files } from "@/app/photos";

/** This Worker's photo files: its R2 bucket, behind the port the use cases use. */
export const files = (): Files => r2Files(env.FILES);
