import { beforeEach, describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import {
  addConsultation,
  archiveClient,
  archiveContract,
  archiveJob,
  createClient,
  createContract,
  createInvoice,
  createJob,
  createProposal,
  createQuote,
  deleteConsultation,
  deleteQuote,
  loadBook,
  moveVisit,
  restoreClient,
  saveDayPlan,
  saveJobDetails,
  setInvoiceStatus,
  toggleSkippedVisit,
  updateConsultation,
  updateJob,
  updateQuote,
  type Store,
} from "./index";

const today = "2026-12-03";
let store: ReturnType<typeof memoryStore>;
beforeEach(() => {
  store = memoryStore();
});

const aClient = (name = "Ada Lovelace") => createClient(store, { name, kind: "individual" });
const aContract = async (clientId: string) =>
  createContract(store, { clientId, startDate: "2026-11-02", everyDays: 14, endDate: null, venue: "The Grove" });
const line = (pounds: number) => ({ description: "Flowers", pricePence: pounds * 100 });
const titles = async (s: Store) => (await loadBook(s)).jobs.map((j) => j.title);

describe("jobs", () => {
  it("are titled with the client's name by default, and keep a typed title", async () => {
    const { id: clientId } = await aClient();
    await createJob(store, { clientId, type: "wedding", date: "2027-06-12" });
    await createJob(store, { clientId, type: "event", title: "  Summer launch " });
    expect(await titles(store)).toEqual(["Ada Lovelace wedding", "Summer launch"]);
  });

  it("find a typed venue again whatever its case and spacing", async () => {
    const { id: clientId } = await aClient();
    await createJob(store, { clientId, type: "event", venue: "Kew Gardens" });
    const { id } = await createJob(store, { clientId, type: "event", venue: " kew gardens " });
    await updateJob(store, id, { venue: "KEW GARDENS" });
    const book = await loadBook(store);
    expect(book.venues.map((v) => v.name)).toEqual(["Kew Gardens"]);
    expect(book.jobs.map((j) => j.venue)).toEqual(["Kew Gardens", "Kew Gardens"]);
  });

  it("refuse a typed value where the price comes from an accepted offer", async () => {
    const { id: clientId } = await aClient();
    await expect(createJob(store, { clientId, type: "wedding", valuePence: 100_00 })).rejects.toThrow(/./);
    expect(await titles(store)).toEqual([]);
  });

  it("keep one day plan, replaced as details arrive", async () => {
    const { id: clientId } = await aClient();
    const { id } = await createJob(store, { clientId, type: "wedding" });
    await saveDayPlan(store, id, { deliveryTime: "09:00", notes: null, onSiteContact: null, access: null, hireItems: null, freelancers: null });
    await saveDayPlan(store, id, { deliveryTime: "10:30", notes: "Side gate", onSiteContact: null, access: null, hireItems: null, freelancers: null });
    expect((await loadBook(store)).dayPlans).toMatchObject([{ jobId: id, deliveryTime: "10:30", notes: "Side gate" }]);
  });
});

describe("a job's details", () => {
  const details = { title: "Ada Lovelace wedding", date: "2027-06-12", venue: null, budgetPence: null, notes: null, valuePence: 900_00 };
  const day = { deliveryTime: "14:30", onSiteContact: null, access: "Side gate", hireItems: null, freelancers: null, notes: null };

  it("save the day with the enquiry, and leave a value that comes from the proposal alone", async () => {
    const { id: clientId } = await aClient();
    const { id } = await createJob(store, { clientId, type: "wedding" });
    await saveJobDetails(store, id, { ...details, day });
    const book = await loadBook(store);
    expect(book.jobs[0]).toMatchObject({ date: "2027-06-12", valuePence: null });
    expect(book.dayPlans).toMatchObject([{ jobId: id, deliveryTime: "14:30", access: "Side gate" }]);
  });

  it("take a typed value for a one-off order, which has no day", async () => {
    const { id: clientId } = await aClient();
    const { id } = await createJob(store, { clientId, type: "order" });
    await saveJobDetails(store, id, { ...details, title: "Posy", day });
    const book = await loadBook(store);
    expect(book.jobs[0]).toMatchObject({ title: "Posy", valuePence: 900_00 });
    expect(book.dayPlans).toEqual([]);
  });

  it("save nothing when the delivery time can't be read", async () => {
    const { id: clientId } = await aClient();
    const { id } = await createJob(store, { clientId, type: "wedding" });
    await expect(saveJobDetails(store, id, { ...details, title: "Renamed", day: { ...day, deliveryTime: "half two" } })).rejects.toThrow("Enter the time like 14:30.");
    expect(await titles(store)).toEqual(["Ada Lovelace wedding"]);
  });
});

describe("quotes", () => {
  it("are numbered, and the accepted one sets the job's value and replaces the one before", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "event" });
    const first = await createQuote(store, { jobId });
    const second = await createQuote(store, { jobId });
    expect((await loadBook(store)).quotes.map((q) => q.title)).toEqual(["Quote", "Quote 2"]);

    expect(await updateQuote(store, first.id, { title: "Quote", lines: [line(500)], notes: null, status: "accepted" }, today)).toEqual({ accepted: true, pricePence: 500_00 });
    await updateQuote(store, second.id, { title: "Quote 2", lines: [line(300), line(450)], notes: null, status: "accepted" }, today);

    const book = await loadBook(store);
    expect(book.jobs[0]!.valuePence).toBe(750_00);
    expect(book.quotes.map((q) => q.status)).toEqual(["replaced", "accepted"]);
  });

  it("set a contract's price per visit", async () => {
    const { id: clientId } = await aClient();
    const { id: contractId } = await aContract(clientId);
    const { id } = await createQuote(store, { contractId });
    await updateQuote(store, id, { title: "Quote", lines: [line(85)], notes: null, status: "accepted" }, today);
    expect((await loadBook(store)).contracts[0]!.perVisitPence).toBe(85_00);
  });

  it("can't be removed while setting the price, and say whose they were when removed", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "event" });
    const accepted = await createQuote(store, { jobId });
    const spare = await createQuote(store, { jobId });
    await updateQuote(store, accepted.id, { title: "Quote", lines: [line(100)], notes: null, status: "accepted" }, today);
    await expect(deleteQuote(store, accepted.id)).rejects.toThrow("This quote sets the price. Accept another before removing it.");
    expect(await deleteQuote(store, spare.id)).toEqual({ jobId });
  });

  it("aren't taken by a wedding, which has one proposal instead", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "wedding", venue: "The Barn" });
    await expect(createQuote(store, { jobId })).rejects.toThrow(/./);
    const p = await createProposal(store, jobId);
    expect(await createProposal(store, jobId)).toEqual(p);
    expect((await loadBook(store)).proposals).toMatchObject([{ jobId, names: "Ada Lovelace", venue: "The Barn" }]);
  });
});

describe("invoices", () => {
  it("are numbered on from the highest", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "order", valuePence: 120_00 });
    const draft = { kind: "one_off" as const, description: "Bouquet", amountPence: 120_00, dueOn: "2026-12-17" };
    await createInvoice(store, { jobId }, draft, today);
    await createInvoice(store, { jobId }, draft, today);
    expect((await loadBook(store)).invoices.map((i) => i.number)).toEqual(["INV-1002", "INV-1001"]);
  });

  it("only change from the page of the work they belong to", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "order", valuePence: 50_00 });
    const { id: otherId } = await createJob(store, { clientId, type: "order", valuePence: 50_00 });
    const { id } = await createInvoice(store, { jobId }, { kind: "one_off", description: "Posy", amountPence: 50_00 }, today);
    await expect(setInvoiceStatus(store, id, "sent", today, { jobId: otherId })).rejects.toThrow("That invoice no longer exists.");
    await setInvoiceStatus(store, id, "sent", today, { jobId });
    expect((await loadBook(store)).invoices[0]).toMatchObject({ status: "sent", issuedOn: today });
  });
});

describe("archiving", () => {
  it("is refused while an invoice is outstanding, and takes the client's work with them", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "order", valuePence: 50_00 });
    const { id } = await createInvoice(store, { jobId }, { kind: "one_off", description: "Posy", amountPence: 50_00 }, today);
    await setInvoiceStatus(store, id, "sent", today);
    await expect(archiveClient(store, clientId, today)).rejects.toThrow(/./);
    await expect(archiveJob(store, jobId, today)).rejects.toThrow(/./);

    await setInvoiceStatus(store, id, "paid", today);
    await archiveClient(store, clientId, today);
    expect(await titles(store)).toEqual([]);
    await restoreClient(store, clientId);
    expect(await titles(store)).toHaveLength(1);
  });

  it("counts the invoices of a contract's jobs", async () => {
    const { id: clientId } = await aClient();
    const { id: contractId } = await aContract(clientId);
    const { id: jobId } = await createJob(store, { clientId, contractId, type: "event" });
    const { id: q } = await createQuote(store, { jobId });
    await updateQuote(store, q, { title: "Quote", lines: [line(200)], notes: null, status: "accepted" }, today);
    const { id } = await createInvoice(store, { jobId }, { kind: "one_off", description: "Christmas", amountPence: 200_00 }, today);
    await setInvoiceStatus(store, id, "sent", today);
    await expect(archiveContract(store, contractId, today)).rejects.toThrow(/./);
  });
});

describe("contract visits", () => {
  it("move, move back, and skip", async () => {
    const { id: clientId } = await aClient();
    const { id: contractId } = await aContract(clientId);
    await moveVisit(store, contractId, "2026-11-16", "2026-11-17");
    await toggleSkippedVisit(store, contractId, "2026-11-30");
    let [k] = (await loadBook(store)).contracts;
    expect(k).toMatchObject({ moves: [{ from: "2026-11-16", to: "2026-11-17" }], skipped: ["2026-11-30"] });

    await moveVisit(store, contractId, "2026-11-16", null);
    await toggleSkippedVisit(store, contractId, "2026-11-30");
    [k] = (await loadBook(store)).contracts;
    expect(k).toMatchObject({ moves: [], skipped: [] });
  });
});

describe("consultations", () => {
  it("belong to the work's own client, and only change from that work's page", async () => {
    const { id: clientId } = await aClient();
    const { id: jobId } = await createJob(store, { clientId, type: "wedding" });
    const { id: otherId } = await createJob(store, { clientId, type: "wedding" });
    const input = { mode: "video" as const, date: "2026-12-10", time: "14:00", title: "First chat", notes: null };
    await addConsultation(store, { jobId }, input);
    const [c] = (await loadBook(store)).consultations;
    expect(c).toMatchObject({ clientId, jobId, title: "First chat" });

    await expect(updateConsultation(store, c!.id, { ...input, title: "Moved" }, { jobId: otherId })).rejects.toThrow("That consultation no longer exists.");
    await deleteConsultation(store, c!.id, { jobId: otherId });
    expect((await loadBook(store)).consultations).toHaveLength(1);
    await deleteConsultation(store, c!.id, { jobId });
    expect((await loadBook(store)).consultations).toHaveLength(0);
  });
});
