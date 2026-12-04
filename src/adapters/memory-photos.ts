import type { PhotoFiles } from "@/app/photos";

/** The Gallery's files in memory, for testing the use cases in Vitest. `keys()` says what is kept. */
export function memoryPhotos(): PhotoFiles & { keys(): string[] } {
  const kept = new Map<string, { body: ArrayBuffer; contentType: string }>();
  return {
    async put(key, body, contentType) {
      kept.set(key, { body, contentType });
    },
    async get(key) {
      return kept.get(key) ?? null;
    },
    async delete(key) {
      kept.delete(key);
    },
    keys: () => [...kept.keys()],
  };
}
