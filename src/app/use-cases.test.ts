import { beforeEach, describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import { standInStripe } from "@/adapters/stand-in-stripe";
import {
  addMeeting,
  answerPrompt,
  archiveClient,
  archiveWedding,
  closeEnquiry,
  convertEnquiry,
  createEnquiry,
  createInvoice,
  createProposal,
  createWedding,
  loadBook,
  markProposalSent,
  recordPayment,
  removeMeeting,
  restoreClient,
  saveDayDetails,
  sendInvoice,
  updateProposal,
  voidInvoice,
} from "./index";

const today = "2030-01-10";
let store: ReturnType<typeof memoryStore>;
beforeEach(() => {
  store = memoryStore();
});

const enquiry = (name = "Sophie & James Hart", venue: string | null = "The Grove Hotel") =>
  createEnquiry(store, { name, email: "sophie@example.com", phone: null, date: "2030-06-15", roughDate: null, venue, source: "instagram", budgetPence: 350000, notes: "Loves sweet peas" });

const aWedding = async () => (await convertEnquiry(store, (await enquiry()).id)).weddingId;
const section = (pounds: number) => ({ title: "Bridal bouquet", description: "", options: [{ label: "Large", description: "", pricePence: pounds * 100 }], chosen: null });

describe("enquiries", () => {
  it("convert into a client and a wedding at Consultation, carrying the details and staying linked", async () => {
    const { id } = await enquiry();
    const { weddingId } = await convertEnquiry(store, id);
    const book = await loadBook(store);
    expect(book.clients).toMatchObject([{ name: "Sophie & James Hart", email: "sophie@example.com" }]);
    expect(book.weddings).toMatchObject([
      { id: weddingId, title: "Sophie & James Hart wedding", stage: "consultation", date: "2030-06-15", venue: "The Grove Hotel", budgetPence: 350000, enquiryId: id },
    ]);
    expect(book.enquiries).toMatchObject([{ id, weddingId }]);
    await expect(convertEnquiry(store, id)).rejects.toThrow("This enquiry is already a wedding.");
  });

  it("close with an optional reason and make no client", async () => {
    const { id } = await enquiry();
    await closeEnquiry(store, id, { reason: "no_reply", note: null }, today);
    const book = await loadBook(store);
    expect(book.enquiries).toMatchObject([{ closedOn: today, lostReason: "no_reply" }]);
    expect(book.clients).toEqual([]);
  });

  it("find a typed venue again whatever its case", async () => {
    await enquiry("Ada", "Kew Gardens");
    await enquiry("Bea", " kew gardens ");
    expect((await loadBook(store)).venues.map((v) => v.name)).toEqual(["Kew Gardens"]);
  });
});

describe("weddings added directly, for backfilling", () => {
  it("start at the stage chosen, titled with the couple's names", async () => {
    await createWedding(store, {
      client: { name: "Lucy Ward", email: null, phone: null, payer: null, notes: null },
      stage: "done",
      title: "",
      date: "2029-09-01",
      roughDate: null,
      venue: null,
      budgetPence: null,
      notes: null,
    });
    expect((await loadBook(store)).weddings).toMatchObject([{ title: "Lucy Ward wedding", stage: "done" }]);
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
    await addMeeting(store, weddingId, { purpose: "initial_consultation", format: "studio", date: "2030-01-20", time: "10:00", notes: null });
    const [m] = (await loadBook(store)).meetings;
    expect(m).toMatchObject({ weddingId, purpose: "initial_consultation", time: "10:00" });
    await removeMeeting(store, "another", m!.id);
    expect((await loadBook(store)).meetings).toHaveLength(1);
    await removeMeeting(store, weddingId, m!.id);
    expect((await loadBook(store)).meetings).toHaveLength(0);
  });

  it("keeps the day's times and custom details", async () => {
    const weddingId = await aWedding();
    await saveDayDetails(store, weddingId, {
      ceremonyTime: "14:00",
      arrivalTime: "9:30",
      takedown: "Next morning, 10am",
      venueContact: "Jo, 07700 900000",
      dayNotes: null,
      customDetails: [{ label: "Florist access", value: "Kitchen door" }, { label: "", value: "" }],
    });
    expect((await loadBook(store)).weddings[0]).toMatchObject({ ceremonyTime: "14:00", arrivalTime: "09:30", customDetails: [{ label: "Florist access", value: "Kitchen door" }] });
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
