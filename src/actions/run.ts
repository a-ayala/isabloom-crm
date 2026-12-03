import { ActionError, defineAction } from "astro:actions";
import type { z } from "astro/zod";
import { Refusal, refuse } from "@/core";
import type { Owner } from "@/app";

/** What the Florist is told when something other than a rule's refusal goes wrong. */
export const FAULT_MESSAGE = "Something went wrong. Nothing was saved.";

/** Where a form action leads: a page to go to (else back where the form was) and what to tell the Florist. */
export type Outcome = { to?: string; notice?: string };

/**
 * Runs a use case. A Refusal becomes an error carrying its own sentence; anything else (a
 * database fault, a bug) is logged, and the Florist is told nothing was saved.
 */
export async function refusals<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof Refusal) throw new ActionError({ code: "BAD_REQUEST", message: e.message });
    console.error(e);
    throw new ActionError({ code: "INTERNAL_SERVER_ERROR", message: FAULT_MESSAGE });
  }
}

/** An action for a plain HTML form: its fields are checked against the schema, then the use case runs. */
export const formAction = <S extends z.ZodObject>(input: S, run: (input: z.output<S>) => Promise<Outcome>) =>
  defineAction<Outcome, "form", S>({
    accept: "form",
    input,
    // The handler's input type is a conditional on S, which TypeScript can't resolve for a generic S.
    handler: ((values: z.output<S>) => refusals(() => run(values))) as never,
  });

/** An action for a form with numbered rows (the quote and proposal editors), read from the raw form. */
export const rawFormAction = <T>(run: (form: FormData) => Promise<T>) =>
  defineAction({ accept: "form", handler: (form: FormData) => refusals(() => run(form)) });

/** The plain fields of a raw form, read with a schema; refused with the first field's own sentence. */
export function readFields<S extends z.ZodObject>(schema: S, form: FormData): z.output<S> {
  const r = schema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  return r.success ? r.data : refuse(r.error.issues[0]?.message ?? FAULT_MESSAGE);
}

/** The Job or Contract a form is for, from its hidden jobId or contractId. */
export const ownerOf = (v: { jobId?: string | null; contractId?: string | null }): Owner =>
  v.jobId ? { jobId: v.jobId } : v.contractId ? { contractId: v.contractId } : refuse("This page is out of date. Reload it and try again.");

/** The page of a Job or Contract. */
export const ownerPage = (o: Owner) => ("jobId" in o ? `/jobs/${o.jobId}` : `/contracts/${o.contractId}`);
