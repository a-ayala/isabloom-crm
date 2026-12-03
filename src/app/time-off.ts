import { checkTimeOff, type IsoDate } from "@/core";
import type { Store } from "./store";

export async function addTimeOff(store: Store, values: { from: IsoDate; to: IsoDate; note: string | null }) {
  checkTimeOff(values);
  await store.commit([{ insert: "timeOff", row: values }]);
}

export async function deleteTimeOff(store: Store, id: string) {
  await store.commit([{ delete: "timeOff", where: { id } }]);
}
