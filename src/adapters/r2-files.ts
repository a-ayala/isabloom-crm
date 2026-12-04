import type { Files } from "@/app/photos";

/** The CRM's files (Gallery photos, PDFs it makes) in an R2 bucket: the FILES binding. */
export function r2Files(bucket: R2Bucket): Files {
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
