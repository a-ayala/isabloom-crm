import { beforeEach, describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import { standInStripe } from "@/adapters/stand-in-stripe";
import {
  addMeeting,
  answerPrompt,
  archiveClient,
  addNote,
  archiveWedding,
  createInvoice,
  createProposal,
  createWedding,
  deleteNote,
  loadBook,
  loadFolder,
  loseWedding,
  markProposalSent,
  recordPayment,
  removeMeeting,
  reopenWedding,
  restoreClient,
  saveDaySheet,
  saveNote,
  sendInvoice,
  setWeddingStage,
  updateProposal,
  voidInvoice,
} from "./index";

const today = "2030-01-10";
let store: ReturnType<typeof memoryStore>;
beforeEach(() => {
  store = memoryStore();
});

/** A new enquiry from the couple, filed in a Folder: Enquiries unless another is given. */
const enquiry = (name = "Sophie & James Hart", venue: string | null = "The Grove Hotel", stage: "enquiry" | "consultation" | "done" = "enquiry") =>
  createWedding(store, {
    client: { name, email: "sophie@example.com", phone: null, payer: null, notes: null },
    stage,
    title: "",
    date: "2030-06-15",
    roughDate: null,
    venue,
    budgetPence: 350000,
    source: "instagram",
    message: "<p>Loves sweet peas</p>",
  });

const aWedding = async () => (await enquiry("Sophie & James Hart", "The Grove Hotel", "consultation")).id;
const section = (pounds: number) => ({ title: "Bridal bouquet", description: "", options: [{ label: "Large", description: "", pricePence: pounds * 100 }], chosen: null });
const kinds = async (weddingId: string) => (await loadFolder(store, weddingId)).papers.map((p) => p.kind);

describe("a new enquiry", () => {
  it("is a client and a wedding in Enquiries, titled with their names, with their message as the first note", async () => {
    const { id } = await enquiry();
    const book = await loadBook(store);
    expect(book.clients).toMatchObject([{ name: "Sophie & James Hart", email: "sophie@example.com" }]);
    expect(book.weddings).toMatchObject([{ id, title: "Sophie & James Hart wedding", stage: "enquiry", date: "2030-06-15", venue: "The Grove Hotel", budgetPence: 350000, source: "instagram" }]);
    expect((await loadFolder(store, id)).papers).toMatchObject([{ kind: "note", title: "Their enquiry", body: "<p>Loves sweet peas</p>" }]);
  });

  it("moves on to Consultations like any wedding, or is lost and reopened", async () => {
    const { id } = await enquiry();
    await loseWedding(store, id, { reason: "no_reply", note: null }, today);
    expect((await loadBook(store)).weddings).toMatchObject([{ stage: "enquiry", lostOn: today, lostReason: "no_reply" }]);
    await reopenWedding(store, id);
    await setWeddingStage(store, id, "consultation");
    expect((await loadBook(store)).weddings).toMatchObject([{ stage: "consultation", lostOn: null }]);
  });

  it("can be filed straight into a later folder, for a wedding she already has, with no message", async () => {
    await createWedding(store, {
      client: { name: "Lucy Ward", email: null, phone: null, payer: null, notes: null },
      stage: "done",
      title: "",
      date: "2029-09-01",
      roughDate: null,
      venue: null,
      budgetPence: null,
      source: null,
      message: null,
    });
    const [w] = (await loadBook(store)).weddings;
    expect(w).toMatchObject({ title: "Lucy Ward wedding", stage: "done" });
    expect(await kinds(w!.id)).toEqual([]);
  });

  it("finds a typed venue again whatever its case", async () => {
    await enquiry("Ada", "Kew Gardens");
    await enquiry("Bea", " kew gardens ");
    expect((await loadBook(store)).venues.map((v) => v.name)).toEqual(["Kew Gardens"]);
  });
});

describe("notes", () => {
  it("are added, titled, written and deleted, as many as she likes", async () => {
    const weddingId = await aWedding();
    const { id } = await addNote(store, weddingId);
    const blank = (await loadFolder(store, weddingId)).papers.find((p) => p.id === id)!;
    expect(blank).toMatchObject({ kind: "note", title: "Untitled note", body: null });
    await saveNote(store, id, { title: " Flowers they love ", body: "<p>Peonies</p>" });
    const saved = (await loadFolder(store, weddingId)).papers.find((p) => p.id === id)!;
    expect(saved).toMatchObject({ title: "Flowers they love", body: "<p>Peonies</p>" });
    expect(saved.updatedAt > blank.updatedAt).toBe(true);
    expect(await deleteNote(store, id)).toEqual({ weddingId });
    expect(await kinds(weddingId)).toEqual(["note"]);
    await expect(saveNote(store, id, { title: "", body: null })).rejects.toThrow("That note no longer exists.");
  });
});

describe("papers", () => {
  it("are made for each meeting, the proposal, each invoice and the day sheet, in the order they were made", async () => {
    const weddingId = await aWedding();
    await addMeeting(store, weddingId, { purpose: "initial_consultation", format: "call", date: "2030-01-20", time: "10:00", notes: null });
    await createProposal(store, weddingId);
    await createProposal(store, weddingId);
    await createInvoice(store, weddingId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await saveDaySheet(store, weddingId, { ceremonyTime: "14:00", arrivalTime: "", takedown: null, venueContact: null, notes: null, customDetails: [] });
    expect(await kinds(weddingId)).toEqual(["note", "meeting", "proposal", "invoice", "day"]);
    expect(await store.find("papers", { weddingId })).toHaveLength(5);
  });

  it("go with their meeting when it is removed", async () => {
    const weddingId = await aWedding();
    await addMeeting(store, weddingId, { purpose: "initial_consultation", format: "call", date: "2030-01-20", time: "10:00", notes: null });
    const [m] = (await loadBook(store)).meetings;
    await removeMeeting(store, weddingId, m!.id);
    expect(await kinds(weddingId)).toEqual(["note"]);
    expect(await store.find("papers", { id: m!.id })).toEqual([]);
  });
});

describe("the wedding's value", () => {
  it("is its proposal total as it stands, changing whenever the proposal does", async () => {
    const weddingId = await aWedding();
    expect((await loadBook(store)).weddings[0]!.valuePence).toBeNull();
    const { id } = await createProposal(store, weddingId);
    expect((await createProposal(store, weddingId)).id).toBe(id);
    await updateProposal(store, id, { sections: [section(150)], fees: [{ label: "Travel", pricePence: 4500 }] });
    expect((await loadBook(store)).weddings[0]!.valuePence).toBe(19500);
    await updateProposal(store, id, { sections: [section(200)], fees: [] });
    expect((await loadBook(store)).weddings[0]!.valuePence).toBe(20000);
  });
});

describe("stage prompts", () => {
  it("ask to move to Proposal when the proposal is sent, and keep the answer", async () => {
    const weddingId = await aWedding();
    const { id } = await createProposal(store, weddingId);
    const sent = await markProposalSent(store, id, today);
    expect(sent.prompt).toEqual({ after: "proposal_sent", to: "proposal" });
    await answerPrompt(store, weddingId, sent.prompt!, false);
    expect((await loadBook(store)).weddings[0]!.stage).toBe("consultation");
    await answerPrompt(store, weddingId, sent.prompt!, true);
    expect((await loadBook(store)).weddings[0]!.stage).toBe("proposal");
    expect((await store.find("stagePrompts", { weddingId })).map((p) => p.accepted)).toEqual([false, true]);
  });

  it("ask to move to Booked when the deposit is paid", async () => {
    const weddingId = await aWedding();
    const { id } = await createInvoice(store, weddingId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: "2030-01-24" });
    await sendInvoice(store, standInStripe(), id, today);
    expect(await recordPayment(store, id, today, today)).toEqual({ weddingId, prompt: { after: "deposit_paid", to: "booked" } });
  });
});

describe("invoices", () => {
  it("are labelled with the wedding and numbered in turn", async () => {
    const weddingId = await aWedding();
    await createInvoice(store, weddingId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await createInvoice(store, weddingId, { kind: "final", description: "Final balance", amountPence: 360000, dueOn: null });
    expect((await loadBook(store)).invoices.map((i) => [i.number, i.label])).toEqual([
      ["INV-1002", "Sophie & James Hart wedding"],
      ["INV-1001", "Sophie & James Hart wedding"],
    ]);
  });

  it("are sent through the payments port, keeping Stripe's id", async () => {
    const weddingId = await aWedding();
    const { id } = await createInvoice(store, weddingId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await sendInvoice(store, standInStripe(), id, today);
    expect((await loadBook(store)).invoices).toMatchObject([{ status: "sent", issuedOn: today, stripeInvoiceId: "in_standin_inv1001" }]);
    await expect(sendInvoice(store, standInStripe(), id, today)).rejects.toThrow("A sent invoice can't be marked sent.");
  });

  it("refuse nothing to pay, and only change for their own wedding", async () => {
    const weddingId = await aWedding();
    await expect(createInvoice(store, weddingId, { kind: "extra", description: "Extra", amountPence: 0, dueOn: null })).rejects.toThrow("The amount must be more than zero.");
    const { id } = await createInvoice(store, weddingId, { kind: "deposit", description: "Deposit", amountPence: 100, dueOn: null });
    await expect(voidInvoice(store, id, today, "another")).rejects.toThrow("That invoice no longer exists.");
    await voidInvoice(store, id, today, weddingId);
    expect((await loadBook(store)).invoices[0]!.status).toBe("void");
  });
});

describe("meetings and the day", () => {
  it("add and remove a wedding's meetings", async () => {
    const weddingId = await aWedding();
    await addMeeting(store, weddingId, { purpose: "initial_consultation", format: "call", date: "2030-01-20", time: "10:00", notes: null });
    const [m] = (await loadBook(store)).meetings;
    expect(m).toMatchObject({ weddingId, purpose: "initial_consultation", time: "10:00" });
    await removeMeeting(store, "another", m!.id);
    expect((await loadBook(store)).meetings).toHaveLength(1);
    await removeMeeting(store, weddingId, m!.id);
    expect((await loadBook(store)).meetings).toHaveLength(0);
  });

  it("keeps the day's times and custom details on one day sheet", async () => {
    const weddingId = await aWedding();
    const day = { ceremonyTime: "14:00", arrivalTime: "9:30", takedown: "Next morning, 10am", venueContact: "Jo, 07700 900000", notes: null };
    await saveDaySheet(store, weddingId, { ...day, customDetails: [{ label: "Florist access", value: "Kitchen door" }, { label: "", value: "" }] });
    await saveDaySheet(store, weddingId, { ...day, customDetails: [{ label: "Florist access", value: "Side gate" }] });
    expect((await loadFolder(store, weddingId)).daySheet).toMatchObject({ ceremonyTime: "14:00", arrivalTime: "09:30", customDetails: [{ label: "Florist access", value: "Side gate" }] });
    expect(await store.find("daySheets", { weddingId })).toHaveLength(1);
  });
});

describe("archiving", () => {
  it("waits for outstanding invoices, and a client takes their weddings with them", async () => {
    const weddingId = await aWedding();
    const { id } = await createInvoice(store, weddingId, { kind: "deposit", description: "Deposit", amountPence: 100, dueOn: null });
    await expect(archiveWedding(store, weddingId, today)).rejects.toThrow("Settle this wedding's invoices before archiving");
    await voidInvoice(store, id, today);
    const [client] = (await loadBook(store)).clients;
    await archiveClient(store, client!.id, today);
    expect((await loadBook(store)).weddings).toEqual([]);
    await restoreClient(store, client!.id);
    expect((await loadBook(store)).weddings).toHaveLength(1);
  });
});
