import type { PhotoFiles } from "@/app/photos";

/** The Gallery's files in an R2 bucket (the PHOTOS binding). */
export function r2Photos(bucket: R2Bucket): PhotoFiles {
  return {
    async put(key, body, contentType) {
      await bucket.put(key, body, { httpMetadata: { contentType } });
    },
    async get(key) {
      const object = await bucket.get(key);
      return object ? { body: object.body, contentType: object.httpMetadata?.contentType ?? "application/octet-stream" } : null;
    },
    async delete(key) {
      await bucket.delete(key);
    },
  };
}
