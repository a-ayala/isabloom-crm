import { beforeEach, describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import { standInStripe } from "@/adapters/stand-in-stripe";
import { memoryFiles } from "@/adapters/memory-files";
import { standInPdf } from "@/adapters/stand-in-pdf";
import {
  addLink,
  addMeeting,
  addNote,
  archiveCouple,
  createCouple,
  createInvoice,
  createProposal,
  deleteNote,
  fileCouple,
  loadBinder,
  loadBook,
  makeInvoicePdf,
  makeProposalPdf,
  openEnquiry,
  recordDepositPayment,
  recordPayment,
  removeLink,
  removeMeeting,
  restoreCouple,
  saveCoupleDetails,
  saveDaySheet,
  saveNote,
  sendInvoice,
  updateProposal,
  voidInvoice,
} from "./index";

const today = "2030-01-10";
let store: ReturnType<typeof memoryStore>;
beforeEach(() => {
  store = memoryStore();
});

const details = { email: "sophie@example.com", phone: null, payer: null, date: "2030-06-15", roughDate: null, budgetPence: 350000, source: "instagram" as const };

/** A new enquiry from the couple, filed in a Folder: Enquiries unless another is given. */
const enquiry = (names = "Sophie & James Hart", venue: string | null = "The Grove Hotel", folder: "enquiries" | "prospect" | "done" = "enquiries") =>
  createCouple(store, { ...details, names, venue, folder, message: "<p>Loves sweet peas</p>" });

const aCouple = async () => (await enquiry("Sophie & James Hart", "The Grove Hotel", "prospect")).id;
const section = (pounds: number) => ({ title: "Bridal bouquet", description: "", options: [{ description: "", pricePence: pounds * 100 }], chosen: null });
const kinds = async (coupleId: string) => (await loadBinder(store, coupleId)).entries.map((p) => p.kind);
const folderOf = async () => (await loadBook(store)).couples[0]!.folder;

describe("a new enquiry", () => {
  it("is a couple in Enquiries, with their message as their Enquiry, the first entry in the binder", async () => {
    const { id } = await enquiry();
    expect((await loadBook(store)).couples).toMatchObject([
      { id, names: "Sophie & James Hart", email: "sophie@example.com", folder: "enquiries", date: "2030-06-15", venue: "The Grove Hotel", budgetPence: 350000, source: "instagram" },
    ]);
    const [entry] = (await loadBinder(store, id)).entries;
    expect(entry).toMatchObject({ kind: "enquiry", message: "<p>Loves sweet peas</p>" });
    expect((await openEnquiry(store, entry!.id)).couple.id).toBe(id);
  });

  it("can be filed straight into another folder, for a couple she already has, with no message", async () => {
    await createCouple(store, { ...details, names: "Lucy Ward", email: null, venue: null, folder: "done", message: null });
    const [c] = (await loadBook(store)).couples;
    expect(c).toMatchObject({ names: "Lucy Ward", folder: "done" });
    expect(await kinds(c!.id)).toEqual([]);
  });

  it("needs the couple's names", async () => {
    await expect(createCouple(store, { ...details, names: " ", venue: null, folder: "enquiries", message: null })).rejects.toThrow("Give the couple's names.");
  });

  it("finds a typed venue again whatever its case", async () => {
    await enquiry("Ada", "Kew Gardens");
    await enquiry("Bea", " kew gardens ");
    expect((await loadBook(store)).venues.map((v) => v.name)).toEqual(["Kew Gardens"]);
  });
});

describe("a couple", () => {
  it("is moved to whichever folder the Florist chooses, in any order", async () => {
    const id = await aCouple();
    await fileCouple(store, id, "done");
    expect(await folderOf()).toBe("done");
    await fileCouple(store, id, "enquiries");
    expect(await folderOf()).toBe("enquiries");
  });

  it("keeps why they were lost while in Lost", async () => {
    const id = await aCouple();
    await fileCouple(store, id, "lost", { reason: "no_reply", note: null });
    expect((await loadBook(store)).couples).toMatchObject([{ folder: "lost", lostReason: "no_reply" }]);
    await fileCouple(store, id, "prospect");
    expect((await loadBook(store)).couples).toMatchObject([{ folder: "prospect", lostReason: null }]);
  });

  it("has their details changed, names, contact and wedding together", async () => {
    const id = await aCouple();
    await saveCoupleDetails(store, id, { ...details, names: "Sophie & James", phone: "07700 900000", payer: "Sophie's parents", venue: "Kew Gardens" });
    expect((await loadBook(store)).couples).toMatchObject([{ names: "Sophie & James", phone: "07700 900000", payer: "Sophie's parents", venue: "Kew Gardens" }]);
  });
});

describe("notes", () => {
  it("are added, titled, written and deleted, as many as she likes", async () => {
    const coupleId = await aCouple();
    const { id } = await addNote(store, coupleId);
    const blank = (await loadBinder(store, coupleId)).entries.find((p) => p.id === id)!;
    expect(blank).toMatchObject({ kind: "note", title: "Untitled note", body: null });
    await saveNote(store, id, { title: " Flowers they love ", body: "<p>Peonies</p>" });
    const saved = (await loadBinder(store, coupleId)).entries.find((p) => p.id === id)!;
    expect(saved).toMatchObject({ title: "Flowers they love", body: "<p>Peonies</p>" });
    expect(saved.updatedAt > blank.updatedAt).toBe(true);
    expect(await deleteNote(store, id)).toEqual({ coupleId });
    expect(await kinds(coupleId)).toEqual(["enquiry"]);
    await expect(saveNote(store, id, { title: "", body: null })).rejects.toThrow("That note no longer exists.");
  });
});

describe("links", () => {
  it("are kept in the binder with their address checked, and taken out again", async () => {
    const coupleId = await aCouple();
    const { id } = await addLink(store, coupleId, { url: "www.pinterest.com/hart", title: null });
    expect((await loadBinder(store, coupleId)).entries.find((p) => p.id === id)).toMatchObject({ kind: "link", title: "pinterest.com", url: "https://www.pinterest.com/hart" });
    await expect(addLink(store, coupleId, { url: "not a link", title: null })).rejects.toThrow("That doesn't look like a web address.");
    expect(await removeLink(store, id)).toEqual({ coupleId });
    expect(await kinds(coupleId)).toEqual(["enquiry"]);
  });
});

describe("entries", () => {
  it("are made for the proposal, each invoice and the day sheet, but not for meetings", async () => {
    const coupleId = await aCouple();
    await addMeeting(store, coupleId, { purpose: "initial_consultation", format: "call", date: "2030-01-20", time: "10:00", notes: null });
    await createProposal(store, coupleId);
    await createProposal(store, coupleId);
    await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await saveDaySheet(store, coupleId, { ceremonyTime: "14:00", arrivalTime: "", takedown: null, venueContact: null, notes: null, customDetails: [] });
    expect((await kinds(coupleId)).toSorted()).toEqual(["day", "enquiry", "invoice", "proposal"]);
    expect(await store.find("entries", { coupleId })).toHaveLength(4);
  });
});

describe("the couple's value", () => {
  it("is its proposal total as it stands, changing whenever the proposal does", async () => {
    const coupleId = await aCouple();
    expect((await loadBook(store)).couples[0]!.valuePence).toBeNull();
    const { id } = await createProposal(store, coupleId);
    expect((await createProposal(store, coupleId)).id).toBe(id);
    await updateProposal(store, id, { sections: [section(150)], fees: [{ label: "Travel", pricePence: 4500 }] });
    expect((await loadBook(store)).couples[0]!.valuePence).toBe(19500);
    await updateProposal(store, id, { sections: [section(200)], fees: [] });
    expect((await loadBook(store)).couples[0]!.valuePence).toBe(20000);
  });
});

describe("nothing moves a couple for her", () => {
  it("when the deposit and final balance are paid", async () => {
    const coupleId = await aCouple();
    const { id } = await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: "2030-01-24" });
    await sendInvoice(store, standInStripe(), id, today);
    await recordPayment(store, id, today);
    expect(await folderOf()).toBe("prospect");
  });
});

describe("invoices", () => {
  it("are labelled with the couple's names and numbered in turn", async () => {
    const coupleId = await aCouple();
    await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await createInvoice(store, coupleId, { kind: "final", description: "Final balance", amountPence: 360000, dueOn: null });
    expect((await loadBook(store)).invoices.map((i) => [i.number, i.label])).toEqual([
      ["INV-1002", "Sophie & James Hart"],
      ["INV-1001", "Sophie & James Hart"],
    ]);
  });

  it("are sent through the payments port, keeping Stripe's id", async () => {
    const coupleId = await aCouple();
    const { id } = await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await sendInvoice(store, standInStripe(), id, today);
    expect((await loadBook(store)).invoices).toMatchObject([{ status: "sent", issuedOn: today, stripeInvoiceId: "in_standin_inv1001" }]);
    await expect(sendInvoice(store, standInStripe(), id, today)).rejects.toThrow("A sent invoice can't be marked sent.");
  });

  it("include her own wedding invoice, marked sent without Stripe, with its deposit and balance paid separately", async () => {
    const coupleId = await aCouple();
    await expect(
      createInvoice(store, coupleId, { kind: "wedding", description: "Wedding flowers", amountPence: 400000, depositPence: 500000, depositDueOn: null, dueOn: null }),
    ).rejects.toThrow("The deposit can't be more than the total.");
    const { id } = await createInvoice(store, coupleId, { kind: "wedding", description: "Wedding flowers", amountPence: 400000, depositPence: 100000, depositDueOn: "2030-01-24", dueOn: "2030-05-15" });
    await sendInvoice(store, standInStripe(), id, today);
    expect((await loadBook(store)).invoices).toMatchObject([{ status: "sent", issuedOn: today, stripeInvoiceId: null, depositPence: 100000, depositDueOn: "2030-01-24" }]);
    await recordDepositPayment(store, id, "2030-01-20");
    expect((await loadBook(store)).invoices).toMatchObject([{ status: "sent", depositPaidAt: "2030-01-20" }]);
    await recordPayment(store, id, "2030-05-01");
    expect((await loadBook(store)).invoices).toMatchObject([{ status: "paid", paidAt: "2030-05-01", depositPaidAt: "2030-01-20" }]);
  });

  it("refuse nothing to pay, and only change for their own couple", async () => {
    const coupleId = await aCouple();
    await expect(createInvoice(store, coupleId, { kind: "extra", description: "Extra", amountPence: 0, dueOn: null })).rejects.toThrow("The amount must be more than zero.");
    const { id } = await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 100, dueOn: null });
    await expect(voidInvoice(store, id, today, "another")).rejects.toThrow("That invoice no longer exists.");
    await voidInvoice(store, id, today, coupleId);
    expect((await loadBook(store)).invoices[0]!.status).toBe("void");
  });
});

describe("meetings and the day", () => {
  it("add and remove a couple's meetings", async () => {
    const coupleId = await aCouple();
    await addMeeting(store, coupleId, { purpose: "initial_consultation", format: "call", date: "2030-01-20", time: "10:00", notes: null });
    const [m] = (await loadBook(store)).meetings;
    expect(m).toMatchObject({ coupleId, purpose: "initial_consultation", time: "10:00" });
    await removeMeeting(store, "another", m!.id);
    expect((await loadBook(store)).meetings).toHaveLength(1);
    await removeMeeting(store, coupleId, m!.id);
    expect((await loadBook(store)).meetings).toHaveLength(0);
  });

  it("keeps the day's times and custom details on one day sheet", async () => {
    const coupleId = await aCouple();
    const day = { ceremonyTime: "14:00", arrivalTime: "9:30", takedown: "Next morning, 10am", venueContact: "Jo, 07700 900000", notes: null };
    await saveDaySheet(store, coupleId, { ...day, customDetails: [{ label: "Florist access", value: "Kitchen door" }, { label: "", value: "" }] });
    await saveDaySheet(store, coupleId, { ...day, customDetails: [{ label: "Florist access", value: "Side gate" }] });
    expect((await loadBinder(store, coupleId)).daySheet).toMatchObject({ ceremonyTime: "14:00", arrivalTime: "09:30", customDetails: [{ label: "Florist access", value: "Side gate" }] });
    expect(await store.find("daySheets", { coupleId })).toHaveLength(1);
  });
});

describe("archiving", () => {
  it("waits for outstanding invoices, and takes the couple out of every list until restored", async () => {
    const coupleId = await aCouple();
    const { id } = await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 100, dueOn: null });
    await expect(archiveCouple(store, coupleId, today)).rejects.toThrow("Settle this couple's invoices before archiving");
    await voidInvoice(store, id, today);
    await archiveCouple(store, coupleId, today);
    expect((await loadBook(store)).couples).toEqual([]);
    expect((await loadBook(store)).archived.map((c) => c.id)).toEqual([coupleId]);
    await restoreCouple(store, coupleId);
    expect((await loadBook(store)).couples).toHaveLength(1);
  });
});

describe("the proposal PDF", () => {
  const page = { url: "https://crm.example/proposals/x/pages", signIn: [] };

  it("is made from the proposal pages, kept, and attached to the proposal, replacing the last one", async () => {
    const files = memoryFiles();
    const { id } = await createProposal(store, await aCouple());
    const first = await makeProposalPdf(store, files, standInPdf(), id, page, "2030-01-20T10:00:00.000Z");
    const second = await makeProposalPdf(store, files, standInPdf(), id, page, "2030-01-21T09:30:00.000Z");
    const [proposal] = await store.find("proposals", { id });
    expect([proposal!.pdfKey, proposal!.pdfMadeAt]).toEqual([second.key, "2030-01-21T09:30:00.000Z"]);
    expect(files.keys()).toEqual([second.key]);
    expect(first.key).not.toBe(second.key);
  });

  it("keeps the last one when the browser can't make a new one", async () => {
    const files = memoryFiles();
    const { id } = await createProposal(store, await aCouple());
    const { key } = await makeProposalPdf(store, files, standInPdf(), id, page, "2030-01-20T10:00:00.000Z");
    const broken = { standIn: false, pdf: async () => Promise.reject(new Error("503")) };
    await expect(makeProposalPdf(store, files, broken, id, page, "2030-01-21T10:00:00.000Z")).rejects.toThrow("The PDF couldn't be made just now.");
    const [proposal] = await store.find("proposals", { id });
    expect(proposal!.pdfKey).toBe(key);
    expect(files.keys()).toEqual([key]);
  });
});

describe("the wedding invoice PDF", () => {
  const page = { url: "https://crm.example/invoices/x/print", signIn: [] };
  const wedding = { kind: "wedding" as const, description: "Wedding flowers", amountPence: 400000, depositPence: 100000, depositDueOn: null, dueOn: null };

  it("is made from the print page, kept, and attached to the invoice, replacing the last one", async () => {
    const files = memoryFiles();
    const coupleId = await aCouple();
    const { id } = await createInvoice(store, coupleId, wedding);
    const first = await makeInvoicePdf(store, files, standInPdf(), id, page, "2030-01-20T10:00:00.000Z", coupleId);
    const second = await makeInvoicePdf(store, files, standInPdf(), id, page, "2030-01-21T09:30:00.000Z", coupleId);
    const [invoice] = await store.find("invoices", { id });
    expect([invoice!.pdfKey, invoice!.pdfMadeAt]).toEqual([second.key, "2030-01-21T09:30:00.000Z"]);
    expect(files.keys()).toEqual([second.key]);
    expect(first.key).not.toBe(second.key);
  });

  it("is only for a wedding invoice, and keeps the last one when the browser can't make a new one", async () => {
    const files = memoryFiles();
    const coupleId = await aCouple();
    const stripe = await createInvoice(store, coupleId, { kind: "deposit", description: "Deposit", amountPence: 40000, dueOn: null });
    await expect(makeInvoicePdf(store, files, standInPdf(), stripe.id, page, "2030-01-20T10:00:00.000Z")).rejects.toThrow("Only a wedding invoice is made into a PDF here.");
    const { id } = await createInvoice(store, coupleId, wedding);
    const { key } = await makeInvoicePdf(store, files, standInPdf(), id, page, "2030-01-20T10:00:00.000Z");
    const broken = { standIn: false, pdf: async () => Promise.reject(new Error("503")) };
    await expect(makeInvoicePdf(store, files, broken, id, page, "2030-01-21T10:00:00.000Z")).rejects.toThrow("The PDF couldn't be made just now.");
    const [invoice] = await store.find("invoices", { id });
    expect(invoice!.pdfKey).toBe(key);
    expect(files.keys()).toEqual([key]);
  });
});
