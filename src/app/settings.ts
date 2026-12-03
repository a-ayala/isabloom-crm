import type { Store } from "./store";

export async function getSettings(store: Store): Promise<Record<string, string>> {
  const { settings } = await store.load(["settings"]);
  return Object.fromEntries(settings.map((r) => [r.key, r.value]));
}

export async function saveSettings(store: Store, values: Record<string, string>) {
  await store.commit(Object.entries(values).map(([key, value]) => ({ upsert: "settings" as const, row: { key, value }, on: "key" as const })));
}
