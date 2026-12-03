import { describe, expect, it } from "vitest";
import { checkArchive, withoutArchived } from "./index";

describe("archiving", () => {
  it("refuses work with an invoice still outstanding", () => {
    expect(() => checkArchive("job", [{ status: "paid" }, { status: "draft" }])).toThrow(
      "Settle this job's invoices before archiving: void any drafts, and mark sent ones paid or void.",
    );
    expect(() => checkArchive("contract", [{ status: "sent" }])).toThrow("Settle this contract's invoices before archiving");
    expect(() => checkArchive("client", [{ status: "sent" }])).toThrow("Settle this client's invoices before archiving");
  });

  it("allows work whose invoices are all paid or void", () => {
    expect(() => checkArchive("job", [])).not.toThrow();
    expect(() => checkArchive("job", [{ status: "void" }, { status: "paid" }])).not.toThrow();
  });
});

describe("the book without archived records", () => {
  const book = {
    clients: [
      { id: "ada", archivedOn: null },
      { id: "old", archivedOn: "2030-01-01" },
    ],
    contracts: [
      { id: "weekly", clientId: "ada", archivedOn: null },
      { id: "ended", clientId: "ada", archivedOn: "2030-01-03" },
      { id: "olds-contract", clientId: "old", archivedOn: null },
    ],
    jobs: [
      { id: "kept", clientId: "ada", contractId: null, archivedOn: null },
      { id: "binned", clientId: "ada", contractId: null, archivedOn: "2030-01-02" },
      { id: "olds", clientId: "old", contractId: null, archivedOn: null },
      { id: "xmas", clientId: "ada", contractId: "ended", archivedOn: null },
      { id: "spring", clientId: "ada", contractId: "weekly", archivedOn: null },
    ],
    invoices: [
      { jobId: "kept", contractId: null, status: "sent" as const },
      { jobId: "binned", contractId: null, status: "void" as const },
      { jobId: "olds", contractId: null, status: "paid" as const },
      { jobId: null, contractId: "ended", status: "void" as const },
      { jobId: null, contractId: "weekly", status: "draft" as const },
    ],
    quotes: [{ jobId: "xmas", contractId: null }, { jobId: null, contractId: "weekly" }],
    proposals: [{ jobId: "binned" }],
    dayPlans: [{ jobId: "olds" }],
    consultations: [
      { clientId: "ada", jobId: null, contractId: null },
      { clientId: "ada", jobId: "binned", contractId: null },
      { clientId: "ada", jobId: null, contractId: "ended" },
      { clientId: "old", jobId: null, contractId: null },
    ],
  };

  it("leaves out archived clients, contracts and jobs, and everything that belongs to them but paid invoices", () => {
    const live = withoutArchived(book);
    expect(live.clients.map((c) => c.id)).toEqual(["ada"]);
    expect(live.contracts.map((k) => k.id)).toEqual(["weekly"]);
    expect(live.jobs.map((j) => j.id)).toEqual(["kept", "spring"]);
    expect(live.invoices.map((i) => i.jobId ?? i.contractId)).toEqual(["kept", "olds", "weekly"]);
    expect(live.quotes).toEqual([{ jobId: null, contractId: "weekly" }]);
    expect(live.proposals).toEqual([]);
    expect(live.dayPlans).toEqual([]);
    expect(live.consultations).toEqual([{ clientId: "ada", jobId: null, contractId: null }]);
  });

  it("lists what is archived, with a client's or contract's work going with it", () => {
    const { archived } = withoutArchived(book);
    expect(archived.clients.map((c) => c.id)).toEqual(["old"]);
    expect(archived.contracts.map((k) => k.id)).toEqual(["ended"]);
    expect(archived.jobs.map((j) => j.id)).toEqual(["binned"]);
  });
});
