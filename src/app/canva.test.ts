import { beforeEach, describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import { Refusal } from "@/core";
import { canvaConnected, canvaSignIn, createCouple, createProposal, disconnectCanva, makeCanvaCopy, saveCanvaSignIn, updateProposal, type Canva } from "./index";

const NOW = 1_900_000_000_000;
let store: ReturnType<typeof memoryStore>;
let sent: { token: string; title: string; fields: Record<string, string> }[];
let renewals: string[];
let revoked: string[];

/** A stand-in for Canva: a template with a few fields, and a renewal that hands out the next tokens. */
const canva: Canva = {
  async renew(refreshToken) {
    renewals.push(refreshToken);
    return { accessToken: "access-2", refreshToken: "refresh-2", expiresAt: NOW + 4 * 3600_000 };
  },
  async templateFields() {
    return ["name_1", "name_2", "date", "section_1_title", "total"];
  },
  async autofill(token, title, fields) {
    sent.push({ token, title, fields });
    return "https://www.canva.com/d/new-design";
  },
  async revoke(token) {
    revoked.push(token);
  },
  // Stands in for encryption: enough to show what is stored is not the token itself.
  seal: async (token) => `sealed:${token}`,
  unseal: async (sealed) => (sealed.startsWith("sealed:") ? sealed.slice(7) : null),
};

async function aProposal() {
  const { id: coupleId } = await createCouple(store, {
    names: "Sophie & James",
    venue: null,
    folder: "prospect",
    email: null,
    phone: null,
    payer: null,
    date: "2030-06-15",
    roughDate: null,
    budgetPence: null,
    source: "email",
    message: null,
  });
  const { id } = await createProposal(store, coupleId);
  await updateProposal(store, id, { sections: [{ title: "Bridal bouquet", description: "", options: [{ pricePence: 15000, description: "" }], chosen: null }] });
  return id;
}

beforeEach(() => {
  store = memoryStore();
  sent = [];
  renewals = [];
  revoked = [];
});

describe("making the Canva copy", () => {
  it("fills the template's own fields from the proposal and keeps the new design's link", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW + 3600_000 });
    const id = await aProposal();
    await makeCanvaCopy(store, canva, id, NOW);
    expect(sent).toEqual([
      { token: "access-1", title: "Sophie & James 15th June 2030", fields: { name_1: "Sophie", name_2: "James", date: "15th June, 2030", section_1_title: "Bridal bouquet", total: "£150" } },
    ]);
    expect((await store.find("proposals", { id }))[0]!.canvaUrl).toBe("https://www.canva.com/d/new-design");
    expect(renewals).toEqual([]);
  });

  it("renews a sign-in about to run out, and keeps the new one before using it", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW + 60_000 });
    await makeCanvaCopy(store, canva, await aProposal(), NOW);
    expect(renewals).toEqual(["refresh-1"]);
    expect(sent[0]!.token).toBe("access-2");
    expect(await canvaSignIn(store, canva)).toEqual({ accessToken: "access-2", refreshToken: "refresh-2", expiresAt: NOW + 4 * 3600_000 });
  });

  it("needs Canva connected first", async () => {
    await expect(makeCanvaCopy(store, canva, await aProposal(), NOW)).rejects.toThrow(new Refusal("Connect Canva in Settings first."));
  });

  it("won't replace a design the proposal already links to", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW + 3600_000 });
    const id = await aProposal();
    await updateProposal(store, id, { canvaUrl: "https://www.canva.com/design/old" });
    await expect(makeCanvaCopy(store, canva, id, NOW)).rejects.toBeInstanceOf(Refusal);
    expect(sent).toEqual([]);
  });

  it("uses the sign-in another request just renewed, when its own renewal is refused", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW });
    const id = await aProposal();
    const raced: Canva = {
      ...canva,
      async renew() {
        await saveCanvaSignIn(store, canva, { accessToken: "access-other", refreshToken: "refresh-other", expiresAt: NOW + 3600_000 });
        throw new Refusal("Canva's sign-in has run out. Connect Canva again in Settings.");
      },
    };
    await makeCanvaCopy(store, raced, id, NOW);
    expect(sent[0]!.token).toBe("access-other");
  });
});

describe("the Canva sign-in", () => {
  it("is stored sealed, never as the tokens themselves", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW });
    const values = (await store.find("settings", {})).map((r) => r.value);
    expect(values).not.toContain("access-1");
    expect(values).not.toContain("refresh-1");
    expect(await canvaConnected(store)).toBe(true);
  });

  it("is withdrawn at Canva and forgotten when disconnected", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW });
    await disconnectCanva(store, canva);
    expect(revoked).toEqual(["refresh-1"]);
    expect(await canvaConnected(store)).toBe(false);
  });

  it("is forgotten even when Canva can't be reached", async () => {
    await saveCanvaSignIn(store, canva, { accessToken: "access-1", refreshToken: "refresh-1", expiresAt: NOW });
    await disconnectCanva(store, { ...canva, revoke: async () => Promise.reject(new Error("offline")) });
    expect(await canvaConnected(store)).toBe(false);
  });
});
