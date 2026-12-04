/**
 * Astro Actions (ADR 0006): every form post. Each action checks its fields against a schema,
 * runs one use case from src/app on this Worker's store, and says where to go next and what
 * to tell the Florist. src/middleware.ts turns that into a redirect with the notice or error.
 */
import { z } from "astro/zod";
import {
  addLink,
  addMeeting,
  addNote,
  addTimeOff,
  archiveCouple,
  createCouple,
  createInvoice,
  makeInvoicePdf,
  createProposal,
  deleteNote,
  deleteTimeOff,
  fileCouple,
  recordDepositPayment,
  recordPayment,
  removeLink,
  removeMeeting,
  restoreCouple,
  saveCoupleDetails,
  saveDaySheet,
  saveNote,
  saveSettings,
  sendInvoice,
  updateMeeting,
  voidInvoice,
} from "@/app";
import { addDays, DEPOSIT_DUE_DAYS, FOLDERS, INVOICE_KINDS, LOST_REASONS, MEETING_FORMATS, MEETING_PURPOSES, refuse, SOURCES } from "@/core";
import { gatherInsights } from "@/insights/gather";
import { sampleDataHere } from "@/lib/environment";
import { FOLDER_LABEL, INVOICE_KIND_LABEL, today } from "@/lib/format";
import { payments } from "@/lib/payments";
import { clearAll, loadSampleData } from "@/lib/seed";
import { store } from "@/lib/store";
import { choice, date, id, optional, optionalDate, pounds, posted, required, richText, text } from "./fields";
import { gallery } from "./gallery";
import { proposals } from "./proposals";
import { formAction, rawFormAction, readFields } from "./run";
import { files } from "@/lib/files";
import { pdfMaker } from "@/lib/pdf";

/** One of a fixed list, or blank for none. */
const optionalChoice = <const T extends string>(options: readonly T[], message: string) =>
  text().transform((s, ctx): T | null => {
    if (!s) return null;
    if ((options as readonly string[]).includes(s)) return s as T;
    ctx.issues.push({ code: "custom", message, input: s });
    return z.NEVER;
  });

const lostFields = { reason: optionalChoice(LOST_REASONS, "Choose a reason, or leave it blank."), note: optional() };

const meetingFields = {
  purpose: choice(MEETING_PURPOSES, "Choose what the meeting is for."),
  format: choice(MEETING_FORMATS, "Choose how the meeting is held."),
  date: optionalDate(),
  time: text(),
  notes: richText(),
};

/** Who the couple are, how to reach them, and their wedding: the same fields for a new Couple and a changed one. */
const coupleFields = {
  names: required("Give the couple's names."),
  email: optional(),
  phone: optional(),
  date: optionalDate(),
  roughDate: optional(),
  venue: optional(),
  source: optionalChoice(SOURCES, "Choose where they came from."),
  budget: pounds(),
};

export const server = {
  folders: {
    /** A Couple filed in another Folder (ADR 0009), from their binder or by dragging. The Florist stays where she was. */
    move: formAction(z.object({ coupleId: id(), folder: choice(FOLDERS, "Choose a folder."), ...lostFields }), async ({ coupleId, folder, ...why }) => {
      await fileCouple(store(), coupleId, folder, why);
      return { notice: `Moved to ${FOLDER_LABEL[folder]}.` };
    }),
  },

  couples: {
    /** A new Couple's binder, filed in Enquiries or, for a couple she already has, another Folder. */
    add: formAction(z.object({ ...coupleFields, folder: choice(FOLDERS, "Choose a folder to file them in."), message: richText() }), async ({ budget, ...v }) => {
      const c = await createCouple(store(), { ...v, payer: null, budgetPence: budget });
      return { to: `/couples/${c.id}`, notice: `Filed in ${FOLDER_LABEL[v.folder]}.` };
    }),
    save: formAction(z.object({ coupleId: id(), ...coupleFields, payer: optional() }), async ({ coupleId, budget, ...v }) => {
      await saveCoupleDetails(store(), coupleId, { ...v, budgetPence: budget });
      return { notice: "Details saved." };
    }),
    saveDay: rawFormAction(async (f) => {
      const v = readFields(z.object({ coupleId: id(), ceremonyTime: text(), arrivalTime: text(), takedown: optional(), venueContact: optional(), notes: richText() }), f);
      const customDetails = [];
      for (let i = 0; f.has(`cd${i}_label`); i++) customDetails.push({ label: posted(f, `cd${i}_label`), value: posted(f, `cd${i}_value`) });
      await saveDaySheet(store(), v.coupleId, { ...v, customDetails });
      return { notice: "Day sheet saved." };
    }),
    startProposal: formAction(z.object({ coupleId: id() }), async ({ coupleId }) => {
      const p = await createProposal(store(), coupleId);
      return { to: `/proposals/${p.id}`, notice: "Proposal started." };
    }),
    archive: formAction(z.object({ coupleId: id() }), async ({ coupleId }) => {
      await archiveCouple(store(), coupleId, today());
      return { to: "/", notice: "Couple archived. You can restore them from Archive." };
    }),
  },

  notes: {
    /** A blank Note in the Couple's binder, opened straight away to write in. */
    add: formAction(z.object({ coupleId: id() }), async ({ coupleId }) => {
      const n = await addNote(store(), coupleId);
      return { to: `/notes/${n.id}` };
    }),
    save: formAction(z.object({ noteId: id(), title: text(), body: richText() }), async ({ noteId, ...v }) => {
      await saveNote(store(), noteId, v);
      return { notice: "Note saved." };
    }),
    delete: formAction(z.object({ noteId: id() }), async ({ noteId }) => {
      const { coupleId } = await deleteNote(store(), noteId);
      return { to: `/couples/${coupleId}`, notice: "Note deleted." };
    }),
  },

  links: {
    add: formAction(z.object({ coupleId: id(), url: text(), title: optional() }), async ({ coupleId, ...link }) => {
      await addLink(store(), coupleId, link);
      return { to: `/couples/${coupleId}`, notice: "Link added." };
    }),
    remove: formAction(z.object({ linkId: id() }), async ({ linkId }) => {
      const { coupleId } = await removeLink(store(), linkId);
      return { to: `/couples/${coupleId}`, notice: "Link removed." };
    }),
  },

  meetings: {
    add: formAction(z.object({ coupleId: id(), ...meetingFields }), async ({ coupleId, ...v }) => {
      const m = await addMeeting(store(), coupleId, v);
      return { to: `/meetings/${m.id}`, notice: "Meeting added to the calendar." };
    }),
    save: formAction(z.object({ coupleId: id(), meetingId: id(), ...meetingFields }), async ({ coupleId, meetingId, ...v }) => {
      await updateMeeting(store(), coupleId, meetingId, v);
      return { notice: "Meeting saved." };
    }),
    remove: formAction(z.object({ coupleId: id(), meetingId: id() }), async (v) => {
      await removeMeeting(store(), v.coupleId, v.meetingId);
      return { to: `/couples/${v.coupleId}`, notice: "Meeting removed." };
    }),
  },

  invoices: {
    create: formAction(
      z.object({
        coupleId: id(),
        kind: choice(INVOICE_KINDS, "Choose an invoice type."),
        amount: pounds("Enter an amount in pounds, like 1200 or 1,200.50."),
        description: text(),
        dueOn: optionalDate(),
        // A Wedding invoice's Deposit, inside the amount, and when it is due.
        deposit: pounds(),
        depositDueOn: optionalDate(),
      }),
      async ({ coupleId, amount, description, dueOn, kind, deposit, depositDueOn }) => {
        const values =
          kind === "wedding"
            ? { kind, description: description || INVOICE_KIND_LABEL[kind], amountPence: amount, depositPence: deposit, depositDueOn: depositDueOn ?? addDays(today(), DEPOSIT_DUE_DAYS), dueOn }
            : { kind, description: description || INVOICE_KIND_LABEL[kind], amountPence: amount, dueOn: dueOn ?? addDays(today(), 14) };
        const i = await createInvoice(store(), coupleId, values);
        return { to: `/invoices/${i.id}`, notice: "Draft invoice created." };
      },
    ),
    /** From the Invoice itself (only that Couple's can change) or the Invoices page. */
    send: formAction(z.object({ coupleId: optional(), invoiceId: id() }), async (v) => {
      const sent = await sendInvoice(store(), payments(), v.invoiceId, today(), v.coupleId ?? undefined);
      return { notice: sent.through === "stripe" ? "Invoice sent." : "Invoice marked sent." };
    }),
    /** Marked paid by hand on a day (backfilling), or "Simulate payment" while Stripe is the stand-in. */
    pay: formAction(z.object({ coupleId: optional(), invoiceId: id(), paidOn: optionalDate() }), async (v) => {
      await recordPayment(store(), v.invoiceId, v.paidOn ?? today(), v.coupleId ?? undefined);
      return { notice: "Invoice marked paid." };
    }),
    /** A Wedding invoice's PDF, made from its print page and kept with it. */
    makePdf: rawFormAction(async (f, context) => {
      const { invoiceId, coupleId } = readFields(z.object({ coupleId: optional(), invoiceId: id() }), f);
      const url = new URL(`/invoices/${invoiceId}/print`, context.url).toString();
      // Cloudflare Access's sign-in cookie; there is none in development or staging's open mode.
      const access = context.cookies.get("CF_Authorization")?.value;
      await makeInvoicePdf(store(), files(), pdfMaker(), invoiceId, { url, signIn: access ? [{ name: "CF_Authorization", value: access }] : [] }, new Date().toISOString(), coupleId ?? undefined);
      return { notice: "PDF made and kept with the invoice." };
    }),
    /** A Wedding invoice's Deposit, paid on a day. */
    payDeposit: formAction(z.object({ coupleId: optional(), invoiceId: id(), paidOn: optionalDate() }), async (v) => {
      await recordDepositPayment(store(), v.invoiceId, v.paidOn ?? today(), v.coupleId ?? undefined);
      return { notice: "Deposit marked paid." };
    }),
    void: formAction(z.object({ coupleId: optional(), invoiceId: id() }), async (v) => {
      await voidInvoice(store(), v.invoiceId, today(), v.coupleId ?? undefined);
      return { notice: "Invoice voided." };
    }),
  },

  timeOff: {
    add: formAction(z.object({ from: date("Pick the first day off."), to: optionalDate(), note: optional() }), async (v) => {
      await addTimeOff(store(), { from: v.from, to: v.to ?? v.from, note: v.note });
      return { notice: "Time off added to the calendar." };
    }),
    remove: formAction(z.object({ timeOffId: id() }), async (v) => {
      await deleteTimeOff(store(), v.timeOffId);
      return { notice: "Time off removed." };
    }),
  },

  archive: {
    restore: formAction(z.object({ coupleId: id() }), async ({ coupleId }) => {
      await restoreCouple(store(), coupleId);
      return { notice: "Couple restored." };
    }),
  },

  settings: {
    save: formAction(z.object({ business_name: text(), invoice_email: text(), vat_number: text(), deposit_note: text(), payment_details: text() }), async (v) => {
      await saveSettings(store(), v);
      return { notice: "Settings saved." };
    }),
    gatherInsights: formAction(z.object({}), async () => {
      const { snapshots } = await gatherInsights(today());
      return { notice: `Insights gathered for ${snapshots} booked couple${snapshots === 1 ? "" : "s"}.` };
    }),
    /** Staging and local development only, and only with the box ticked: both replace every record. */
    loadSample: formAction(z.object({ confirm: text() }), async (v) => {
      checkWipe(v.confirm);
      await loadSampleData(today());
      return { to: "/", notice: "Sample data loaded." };
    }),
    clear: formAction(z.object({ confirm: text() }), async (v) => {
      checkWipe(v.confirm);
      await clearAll();
      return { to: "/", notice: "All records deleted." };
    }),
  },

  proposals,
  gallery,
};

function checkWipe(confirm: string) {
  if (!sampleDataHere()) refuse("Sample data can only be loaded or wiped on the preview site.");
  if (confirm !== "yes") refuse("Tick the box to confirm. This replaces every record.");
}
