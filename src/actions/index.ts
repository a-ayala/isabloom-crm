/**
 * Astro Actions (ADR 0006): every form post. Each action checks its fields against a schema,
 * runs one use case from src/app on this Worker's store, and says where to go next and what
 * to tell the Florist. src/middleware.ts turns that into a redirect with the notice or error.
 */
import { z } from "astro/zod";
import {
  addMeeting,
  addNote,
  addTimeOff,
  answerPrompt,
  archiveClient,
  archiveWedding,
  createInvoice,
  createProposal,
  createWedding,
  deleteNote,
  deleteTimeOff,
  loseWedding,
  recordPayment,
  removeMeeting,
  reopenWedding,
  restoreClient,
  restoreWedding,
  saveDaySheet,
  saveNote,
  saveSettings,
  saveWeddingDetails,
  sendInvoice,
  setWeddingStage,
  updateClient,
  updateMeeting,
  voidInvoice,
} from "@/app";
import { addDays, INVOICE_KINDS, LOST_REASONS, MEETING_FORMATS, MEETING_PURPOSES, PROMPT_AFTER, refuse, SOURCES, STAGES, type StagePrompt } from "@/core";
import { gatherInsights } from "@/insights/gather";
import { sampleDataHere } from "@/lib/environment";
import { FOLDER_LABEL, INVOICE_KIND_LABEL, STAGE_LABEL, today } from "@/lib/format";
import { payments } from "@/lib/payments";
import { clearAll, loadSampleData } from "@/lib/seed";
import { store } from "@/lib/store";
import { choice, date, id, optional, optionalDate, pounds, posted, required, richText, text } from "./fields";
import { proposals } from "./proposals";
import { formAction, rawFormAction, readFields } from "./run";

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

const clientFields = { name: required("Give the client a name."), email: optional(), phone: optional(), payer: optional(), notes: optional() };

/** Where to go after a key action: the Wedding's page, asking "Move to …?" when a prompt applies. */
const weddingPage = (weddingId: string, prompt: StagePrompt | null) =>
  `/weddings/${weddingId}${prompt ? `?prompt=${prompt.to}&after=${prompt.after}` : ""}`;

export const server = {
  folders: {
    /** A Wedding moved to another Folder (ADR 0008): its Stage changes, and the Florist stays where she was. */
    move: formAction(z.object({ weddingId: id(), stage: choice(STAGES, "Choose a folder.") }), async (v) => {
      await setWeddingStage(store(), v.weddingId, v.stage);
      return { notice: `Moved to ${FOLDER_LABEL[v.stage]}.` };
    }),
  },

  weddings: {
    /** A new Client's folder, filed in Enquiries or, for a wedding she already has, a later Folder. */
    add: formAction(
      z.object({
        name: required("Give the couple's names."),
        email: optional(),
        phone: optional(),
        stage: choice(STAGES, "Choose a folder to file it in."),
        date: optionalDate(),
        roughDate: optional(),
        venue: optional(),
        source: optionalChoice(SOURCES, "Choose where they came from."),
        budget: pounds(),
        message: richText(),
      }),
      async ({ name, email, phone, budget, ...v }) => {
        const w = await createWedding(store(), { ...v, title: "", budgetPence: budget, client: { name, email, phone, payer: null, notes: null } });
        return { to: `/weddings/${w.id}`, notice: `Filed in ${FOLDER_LABEL[v.stage]}.` };
      },
    ),
    save: formAction(
      z.object({
        weddingId: id(),
        title: required("Give the wedding a title."),
        date: optionalDate(),
        roughDate: optional(),
        venue: optional(),
        budget: pounds(),
        source: optionalChoice(SOURCES, "Choose where they came from."),
      }),
      async ({ weddingId, budget, ...v }) => {
        await saveWeddingDetails(store(), weddingId, { ...v, budgetPence: budget });
        return { notice: "Details saved." };
      },
    ),
    saveDay: rawFormAction(async (f) => {
      const v = readFields(z.object({ weddingId: id(), ceremonyTime: text(), arrivalTime: text(), takedown: optional(), venueContact: optional(), notes: richText() }), f);
      const customDetails = [];
      for (let i = 0; f.has(`cd${i}_label`); i++) customDetails.push({ label: posted(f, `cd${i}_label`), value: posted(f, `cd${i}_value`) });
      await saveDaySheet(store(), v.weddingId, { ...v, customDetails });
      return { notice: "Day sheet saved." };
    }),
    stage: formAction(z.object({ weddingId: id(), stage: choice(STAGES, "Choose a stage.") }), async (v) => {
      await setWeddingStage(store(), v.weddingId, v.stage);
      return { to: `/weddings/${v.weddingId}`, notice: `Moved to ${STAGE_LABEL[v.stage]}.` };
    }),
    answerPrompt: formAction(
      z.object({ weddingId: id(), to: choice(STAGES, "This page is out of date."), after: choice(PROMPT_AFTER, "This page is out of date."), answer: choice(["yes", "no"] as const, "Choose yes or not now.") }),
      async (v) => {
        await answerPrompt(store(), v.weddingId, { after: v.after, to: v.to }, v.answer === "yes");
        return { to: `/weddings/${v.weddingId}`, ...(v.answer === "yes" ? { notice: `Moved to ${STAGE_LABEL[v.to]}.` } : {}) };
      },
    ),
    lose: formAction(z.object({ weddingId: id(), ...lostFields }), async (v) => {
      await loseWedding(store(), v.weddingId, { reason: v.reason, note: v.note }, today());
      return { notice: "Marked as lost." };
    }),
    reopen: formAction(z.object({ weddingId: id() }), async (v) => {
      await reopenWedding(store(), v.weddingId);
      return { notice: "Reopened." };
    }),
    startProposal: formAction(z.object({ weddingId: id() }), async ({ weddingId }) => {
      const p = await createProposal(store(), weddingId);
      return { to: `/proposals/${p.id}`, notice: "Proposal started." };
    }),
    archive: formAction(z.object({ weddingId: id() }), async ({ weddingId }) => {
      await archiveWedding(store(), weddingId, today());
      return { to: "/weddings", notice: "Wedding archived. You can restore it from Archive." };
    }),
  },

  notes: {
    /** A blank Note in the Wedding's folder, opened straight away to write in. */
    add: formAction(z.object({ weddingId: id() }), async ({ weddingId }) => {
      const n = await addNote(store(), weddingId);
      return { to: `/notes/${n.id}` };
    }),
    save: formAction(z.object({ noteId: id(), title: text(), body: richText() }), async ({ noteId, ...v }) => {
      await saveNote(store(), noteId, v);
      return { notice: "Note saved." };
    }),
    delete: formAction(z.object({ noteId: id() }), async ({ noteId }) => {
      const { weddingId } = await deleteNote(store(), noteId);
      return { to: `/weddings/${weddingId}`, notice: "Note deleted." };
    }),
  },

  meetings: {
    add: formAction(z.object({ weddingId: id(), ...meetingFields }), async ({ weddingId, ...v }) => {
      const m = await addMeeting(store(), weddingId, v);
      return { to: `/meetings/${m.id}`, notice: "Meeting added to the calendar." };
    }),
    save: formAction(z.object({ weddingId: id(), meetingId: id(), ...meetingFields }), async ({ weddingId, meetingId, ...v }) => {
      await updateMeeting(store(), weddingId, meetingId, v);
      return { notice: "Meeting saved." };
    }),
    remove: formAction(z.object({ weddingId: id(), meetingId: id() }), async (v) => {
      await removeMeeting(store(), v.weddingId, v.meetingId);
      return { to: `/weddings/${v.weddingId}`, notice: "Meeting removed." };
    }),
  },

  invoices: {
    create: formAction(
      z.object({
        weddingId: id(),
        kind: choice(INVOICE_KINDS, "Choose an invoice type."),
        amount: pounds("Enter an amount in pounds, like 1200 or 1,200.50."),
        description: text(),
        dueOn: optionalDate(),
      }),
      async ({ weddingId, amount, description, dueOn, kind }) => {
        const i = await createInvoice(store(), weddingId, { kind, description: description || INVOICE_KIND_LABEL[kind], amountPence: amount, dueOn: dueOn ?? addDays(today(), 14) });
        return { to: `/invoices/${i.id}`, notice: "Draft invoice created." };
      },
    ),
    /** From a Wedding's page (only its own Invoices can change) or the Invoices page. */
    send: formAction(z.object({ weddingId: optional(), invoiceId: id() }), async (v) => {
      await sendInvoice(store(), payments(), v.invoiceId, today(), v.weddingId ?? undefined);
      return { notice: "Invoice sent." };
    }),
    /** Marked paid by hand on a day (backfilling), or "Simulate payment" while Stripe is the stand-in. */
    pay: formAction(z.object({ weddingId: optional(), invoiceId: id(), paidOn: optionalDate() }), async (v) => {
      const t = today();
      const { weddingId, prompt } = await recordPayment(store(), v.invoiceId, v.paidOn ?? t, t, v.weddingId ?? undefined);
      return { ...(v.weddingId ? { to: weddingPage(weddingId, prompt) } : {}), notice: "Invoice marked paid." };
    }),
    void: formAction(z.object({ weddingId: optional(), invoiceId: id() }), async (v) => {
      await voidInvoice(store(), v.invoiceId, today(), v.weddingId ?? undefined);
      return { notice: "Invoice voided." };
    }),
  },

  clients: {
    save: formAction(z.object({ clientId: id(), ...clientFields }), async ({ clientId, ...values }) => {
      await updateClient(store(), clientId, values);
      return { notice: "Client saved." };
    }),
    archive: formAction(z.object({ clientId: id() }), async ({ clientId }) => {
      await archiveClient(store(), clientId, today());
      return { to: "/clients", notice: "Client archived, with their weddings. You can restore them from Archive." };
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
    restore: formAction(z.object({ what: choice(["client", "wedding"] as const, "Choose what to restore."), id: id() }), async ({ what, id }) => {
      if (what === "client") await restoreClient(store(), id);
      else await restoreWedding(store(), id);
      return { notice: what === "client" ? "Client restored, with their weddings." : "Wedding restored." };
    }),
  },

  settings: {
    save: formAction(z.object({ business_name: text(), invoice_email: text(), vat_number: text(), deposit_note: text() }), async (v) => {
      await saveSettings(store(), v);
      return { notice: "Settings saved." };
    }),
    gatherInsights: formAction(z.object({}), async () => {
      const { snapshots } = await gatherInsights(today());
      return { notice: `Insights gathered for ${snapshots} booked wedding${snapshots === 1 ? "" : "s"}.` };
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
};

function checkWipe(confirm: string) {
  if (!sampleDataHere()) refuse("Sample data can only be loaded or wiped on the preview site.");
  if (confirm !== "yes") refuse("Tick the box to confirm. This replaces every record.");
}
