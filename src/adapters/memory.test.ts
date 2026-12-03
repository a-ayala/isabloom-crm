import { describe, expect, it } from "vitest";
import { StoreClash } from "@/app/store";
import { memoryStore } from "./memory";

describe("the in-memory store", () => {
  it("fills defaults from the schema, as D1 does", async () => {
    const store = memoryStore();
    await store.commit([{ insert: "clients", row: { name: "Ada", kind: "individual" } }]);
    const [client] = await store.find("clients", { name: "Ada" });
    expect(client).toMatchObject({ name: "Ada", email: null, archivedOn: null });
    expect(client!.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(client!.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("refuses a taken unique value, and then makes none of the changes", async () => {
    const store = memoryStore();
    const invoice = (id: string) => ({ id, number: "INV-1001", kind: "one_off" as const, description: "Posy", amountPence: 1 });
    await store.commit([{ insert: "invoices", row: invoice("a") }]);
    await expect(store.commit([{ update: "invoices", where: { id: "a" }, set: { description: "Changed" } }, { insert: "invoices", row: invoice("b") }])).rejects.toThrow(StoreClash);
    expect(await store.find("invoices", {})).toMatchObject([{ id: "a", description: "Posy" }]);
  });

  it("matches any of a list, and nothing for an empty one", async () => {
    const store = memoryStore();
    await store.commit(["a", "b", "c"].map((name) => ({ insert: "clients" as const, row: { name, kind: "individual" as const } })));
    expect((await store.find("clients", { name: ["a", "c"] })).map((c) => c.name)).toEqual(["a", "c"]);
    expect(await store.find("clients", { name: [] })).toEqual([]);
  });

  it("won't change or remove rows without saying which", async () => {
    const store = memoryStore();
    await expect(store.commit([{ delete: "clients", where: {} }])).rejects.toThrow("A change must say which rows it is for.");
  });
});
