import { env } from "cloudflare:workers";
import { r2Photos } from "@/adapters/r2-photos";
import type { PhotoFiles } from "@/app/photos";

/** This Worker's photo files: its R2 bucket, behind the port the use cases use. */
export const photoFiles = (): PhotoFiles => r2Photos(env.PHOTOS);
