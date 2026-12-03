import { describe, expect, it } from "vitest";
import { StoreClash } from "@/app/store";
import { memoryStore } from "./memory";

describe("the in-memory store", () => {
  it("fills defaults from the schema, as D1 does", async () => {
    const store = memoryStore();
    await store.commit([{ insert: "couples", row: { names: "Ada & Ben", folder: "enquiring" } }]);
    const [couple] = await store.find("couples", { names: "Ada & Ben" });
    expect(couple).toMatchObject({ names: "Ada & Ben", email: null, archivedOn: null });
    expect(couple!.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(couple!.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("refuses a taken unique value, and then makes none of the changes", async () => {
    const store = memoryStore();
    const invoice = (id: string) => ({ id, number: "INV-1001", coupleId: "w1", label: "Sophie & James Hart", kind: "extra" as const, description: "Posy", amountPence: 1 });
    await store.commit([{ insert: "invoices", row: invoice("a") }]);
    await expect(store.commit([{ update: "invoices", where: { id: "a" }, set: { description: "Changed" } }, { insert: "invoices", row: invoice("b") }])).rejects.toThrow(StoreClash);
    expect(await store.find("invoices", {})).toMatchObject([{ id: "a", description: "Posy" }]);
  });

  it("matches any of a list, and nothing for an empty one", async () => {
    const store = memoryStore();
    await store.commit(["a", "b", "c"].map((names) => ({ insert: "couples" as const, row: { names, folder: "prospect" as const } })));
    expect((await store.find("couples", { names: ["a", "c"] })).map((c) => c.names)).toEqual(["a", "c"]);
    expect(await store.find("couples", { names: [] })).toEqual([]);
  });

  it("won't change or remove rows without saying which", async () => {
    const store = memoryStore();
    await expect(store.commit([{ delete: "couples", where: {} }])).rejects.toThrow("A change must say which rows it is for.");
  });
});
