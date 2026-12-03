/**
 * A rule saying no, in one sentence the Florist can read ("A paid invoice can't be marked void.").
 * Only a Refusal's message is shown on the page; any other error is a fault, logged and hidden.
 */
export class Refusal extends Error {
  override name = "Refusal";
}

/** Throw a Refusal. Usable in an expression: `str(f, "name") || refuse("Give the client a name.")`. */
export function refuse(message: string): never {
  throw new Refusal(message);
}
