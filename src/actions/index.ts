/**
 * Astro Actions (ADR 0006): every form post. Each action checks its fields against a schema,
 * runs one use case from src/app on this Worker's store, and says where to go next and what
 * to tell the Florist. src/middleware.ts turns that into a redirect with the notice or error.
 */
import { z } from "astro/zod";
import {
  addConsultation,
  addPause,
  addTimeOff,
  archiveClient,
  archiveContract,
  archiveJob,
  createClient,
  createConsultation,
  createContract,
  createInvoice,
  createJob,
  createProposal,
  createQuote,
  deleteConsultation,
  deletePause,
  deleteTimeOff,
  loseContract,
  loseJob,
  moveVisit,
  reopenContract,
  reopenJob,
  restoreClient,
  restoreContract,
  restoreJob,
  saveJobDetails,
  saveSettings,
  setContractStage,
  setInvoiceStatus,
  setStage,
  toggleSkippedVisit,
  updateClient,
  updateConsultation,
  updateContract,
} from "@/app";
import { addDays, CONSULTATION_MODES, JOB_TYPES, KINDS, LOST_REASONS, refuse, type LostReason } from "@/core";
import { gatherInsights } from "@/insights/gather";
import { sampleDataHere } from "@/lib/environment";
import { INVOICE_KIND_LABEL, today, TYPE_LABEL } from "@/lib/format";
import { clearAll, loadSampleData } from "@/lib/seed";
import { store } from "@/lib/store";
import { choice, date, id, optional, optionalDate, pounds, required, text } from "./fields";
import { proposals } from "./proposals";
import { quotes } from "./quotes";
import { formAction, ownerOf } from "./run";

const CLIENT_KINDS = ["individual", "couple", "business"] as const;
const EVERY_WEEKS = ["1", "2", "4"] as const;
const BILLING = ["monthly", "per_visit"] as const;

/** Hidden fields naming the Job or Contract a shared form is for. */
const owner = { jobId: optional(), contractId: optional() };

const clientFields = {
  name: required("Give the client a name."),
  kind: choice(CLIENT_KINDS, { fallback: "couple" }),
  email: optional(),
  phone: optional(),
  notes: optional(),
};

const consultationFields = {
  mode: choice(CONSULTATION_MODES, { fallback: "video" }),
  date: optionalDate(),
  time: text(),
  title: text(),
  notes: optional(),
};

const termsFields = {
  title: text(),
  venue: optional(),
  startDate: date("Pick the first visit."),
  everyWeeks: choice(EVERY_WEEKS, "Choose how often the contract visits."),
  perVisit: pounds(),
  billing: choice(BILLING, { fallback: "monthly" }),
  notes: optional(),
};

/** The Client a new Job or Contract is for: one chosen, or a new one by the name typed. */
async function clientFor(v: { clientId: string | null; newClient: string }, kind: (typeof CLIENT_KINDS)[number]) {
  if (v.clientId) return v.clientId;
  const name = v.newClient || refuse("Choose a client or type a new client's name.");
  return (await createClient(store(), { name, kind })).id;
}

const INVOICE_NOTICE = { sent: "Invoice marked sent.", paid: "Invoice marked paid.", void: "Invoice voided." } as const;

export const server = {
  clients: {
    add: formAction(z.object(clientFields), async (v) => {
      const c = await createClient(store(), v);
      return { to: `/clients/${c.id}`, notice: "Client added." };
    }),
    save: formAction(z.object({ clientId: id(), ...clientFields }), async ({ clientId, ...values }) => {
      await updateClient(store(), clientId, values);
      return { notice: "Client saved." };
    }),
    archive: formAction(z.object({ clientId: id() }), async ({ clientId }) => {
      await archiveClient(store(), clientId, today());
      return { to: "/clients", notice: "Client archived, with their contracts and jobs. You can restore them from Archive." };
    }),
  },

  jobs: {
    create: formAction(
      z.object({
        type: choice(JOB_TYPES, "Choose a job type."),
        clientId: optional(),
        newClient: text(),
        contractId: optional(),
        title: text(),
        date: date("Pick a date."),
        venue: optional(),
        budget: pounds(),
        notes: optional(),
        value: pounds(),
      }),
      async ({ type, clientId, newClient, budget, value, ...rest }) => {
        const job = await createJob(store(), {
          ...rest,
          type,
          clientId: await clientFor({ clientId, newClient }, type === "wedding" ? "couple" : type === "order" ? "individual" : "business"),
          budgetPence: budget,
          ...(KINDS[type].priceTyped ? { valuePence: value } : {}),
        });
        return { to: `/jobs/${job.id}`, notice: `${TYPE_LABEL[type]} created.` };
      },
    ),
    saveDetails: formAction(
      z.object({
        jobId: id(),
        title: required("Give the job a title."),
        date: date("Pick a date."),
        venue: optional(),
        budget: pounds(),
        notes: optional(),
        value: pounds(),
        deliveryTime: text(),
        onSiteContact: optional(),
        access: optional(),
        hireItems: optional(),
        freelancers: optional(),
        dayNotes: optional(),
      }),
      async (v) => {
        await saveJobDetails(store(), v.jobId, {
          title: v.title,
          date: v.date,
          venue: v.venue,
          budgetPence: v.budget,
          notes: v.notes,
          valuePence: v.value,
          day: { deliveryTime: v.deliveryTime, onSiteContact: v.onSiteContact, access: v.access, hireItems: v.hireItems, freelancers: v.freelancers, notes: v.dayNotes },
        });
        return { notice: "Details saved." };
      },
    ),
    startProposal: formAction(z.object({ jobId: id() }), async ({ jobId }) => {
      const p = await createProposal(store(), jobId);
      return { to: `/proposals/${p.id}`, notice: "Proposal started." };
    }),
    archive: formAction(z.object({ jobId: id() }), async ({ jobId }) => {
      await archiveJob(store(), jobId, today());
      return { to: "/jobs", notice: "Job archived. You can restore it from Archive." };
    }),
  },

  contracts: {
    create: formAction(z.object({ clientId: optional(), newClient: text(), ...termsFields }), async ({ clientId, newClient, everyWeeks, perVisit, ...rest }) => {
      const contract = await createContract(store(), {
        ...rest,
        clientId: await clientFor({ clientId, newClient }, "business"),
        everyDays: Number(everyWeeks) * 7,
        perVisitPence: perVisit,
      });
      return { to: `/contracts/${contract.id}`, notice: "Contract created." };
    }),
    saveTerms: formAction(
      z.object({ contractId: id(), ...termsFields, title: required("Give the contract a title."), endDate: optionalDate() }),
      async ({ contractId, everyWeeks, perVisit, ...rest }) => {
        await updateContract(store(), contractId, { ...rest, everyDays: Number(everyWeeks) * 7, perVisitPence: perVisit });
        return { notice: "Terms saved." };
      },
    ),
    pause: formAction(z.object({ contractId: id(), from: date("Pick the first day of the pause."), to: optionalDate() }), async (v) => {
      await addPause(store(), v.contractId, v.from, v.to);
      return { notice: "Pause added. Visits in it are left off the calendar and invoices." };
    }),
    unpause: formAction(z.object({ contractId: id(), pauseId: id() }), async (v) => {
      await deletePause(store(), v.contractId, v.pauseId);
      return { notice: "Pause removed." };
    }),
    moveVisit: formAction(z.object({ contractId: id(), from: date("Choose the visit to move."), to: optionalDate() }), async (v) => {
      await moveVisit(store(), v.contractId, v.from, v.to);
      return { notice: v.to ? `Visit moved to ${v.to}.` : "Visit back on its usual date." };
    }),
    skipVisit: formAction(z.object({ contractId: id(), date: date("Unknown visit.") }), async (v) => {
      await toggleSkippedVisit(store(), v.contractId, v.date);
      return {};
    }),
    archive: formAction(z.object({ contractId: id() }), async ({ contractId }) => {
      await archiveContract(store(), contractId, today());
      return { to: "/contracts", notice: "Contract archived, with its jobs. You can restore it from Archive." };
    }),
  },

  /** Posts a Job's page and a Contract's page share: the Pipeline, Invoices and Quotes. The use cases refuse what the work doesn't take. */
  work: {
    stage: formAction(z.object({ ...owner, stage: text() }), async (v) => {
      const o = ownerOf(v);
      await ("jobId" in o ? setStage(store(), o.jobId, v.stage, today()) : setContractStage(store(), o.contractId, v.stage, today()));
      return { notice: `Moved to ${v.stage}.` };
    }),
    lose: formAction(z.object({ ...owner, reason: choice(Object.keys(LOST_REASONS) as LostReason[], "Choose why it was lost.") }), async (v) => {
      const o = ownerOf(v);
      await ("jobId" in o ? loseJob(store(), o.jobId, v.reason, today()) : loseContract(store(), o.contractId, v.reason, today()));
      return { notice: "Marked as lost." };
    }),
    reopen: formAction(z.object(owner), async (v) => {
      const o = ownerOf(v);
      await ("jobId" in o ? reopenJob(store(), o.jobId) : reopenContract(store(), o.contractId));
      return { notice: "Reopened." };
    }),
    invoice: formAction(
      z.object({
        ...owner,
        kind: choice(["deposit", "final", "monthly", "visit", "one_off"] as const, "Choose an invoice type."),
        amount: pounds("Enter an amount in pounds, like 1200 or 1,200.50."),
        description: text(),
        dueOn: optionalDate(),
        period: optional(),
        visitDate: optionalDate(),
      }),
      async ({ jobId, contractId, amount, description, dueOn, ...rest }) => {
        const t = today();
        await createInvoice(
          store(),
          ownerOf({ jobId, contractId }),
          { ...rest, description: description || INVOICE_KIND_LABEL[rest.kind], amountPence: amount!, dueOn: dueOn ?? addDays(t, 14) },
          t,
        );
        return { notice: "Draft invoice created." };
      },
    ),
    quote: formAction(z.object(owner), async (v) => {
      const q = await createQuote(store(), ownerOf(v));
      return { to: `/quotes/${q.id}`, notice: "Quote started." };
    }),
  },

  invoices: {
    /** From an Invoice row. From a Job's or Contract's page, only its own Invoices can change. */
    setStatus: formAction(z.object({ ...owner, invoiceId: id(), to: choice(["sent", "paid", "void"] as const, "Choose what to mark the invoice.") }), async (v) => {
      await setInvoiceStatus(store(), v.invoiceId, v.to, today(), v.jobId || v.contractId ? ownerOf(v) : undefined);
      return { notice: INVOICE_NOTICE[v.to] };
    }),
  },

  consultations: {
    /** From a Client's page or the calendar. "Work" is a Job or Contract of theirs, posted as job:ID or contract:ID. */
    add: formAction(z.object({ clientId: required("Choose a client."), work: text(), ...consultationFields }), async ({ work, ...v }) => {
      const [kind, workId] = work.split(":");
      await createConsultation(store(), { ...v, jobId: kind === "job" ? workId : null, contractId: kind === "contract" ? workId : null });
      return { notice: "Consultation added to the calendar." };
    }),
    /** From a Job's or Contract's page, for its own Client. */
    addToWork: formAction(z.object({ ...owner, ...consultationFields }), async ({ jobId, contractId, ...v }) => {
      await addConsultation(store(), ownerOf({ jobId, contractId }), v);
      return { notice: "Consultation added." };
    }),
    save: formAction(z.object({ ...owner, consultationId: id(), ...consultationFields }), async ({ jobId, contractId, consultationId, ...v }) => {
      await updateConsultation(store(), consultationId, v, ownerOf({ jobId, contractId }));
      return { notice: "Consultation saved." };
    }),
    /** Given whose it is (a Client, Job or Contract), so a stale page can't remove another's. */
    remove: formAction(z.object({ ...owner, clientId: optional(), consultationId: id() }), async ({ consultationId, clientId, ...v }) => {
      await deleteConsultation(store(), consultationId, clientId ? { clientId } : ownerOf(v));
      return { notice: "Consultation removed." };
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
    restore: formAction(z.object({ what: choice(["client", "contract", "job"] as const, "Choose what to restore."), id: id() }), async ({ what, id }) => {
      if (what === "client") await restoreClient(store(), id);
      if (what === "contract") await restoreContract(store(), id);
      if (what === "job") await restoreJob(store(), id);
      return { notice: what === "client" ? "Client restored, with their contracts and jobs." : what === "contract" ? "Contract restored, with its jobs." : "Job restored." };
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

  quotes,
  proposals,
};

function checkWipe(confirm: string) {
  if (!sampleDataHere()) refuse("Sample data can only be loaded or wiped on the preview site.");
  if (confirm !== "yes") refuse("Tick the box to confirm. This replaces every record.");
}

