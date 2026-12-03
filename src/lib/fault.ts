/**
 * What to log about an unexpected fault: its name and message, without the values a failed
 * database query carries ("params: …"), which can hold couples' names and emails.
 */
export function faultSummary(e: unknown): string {
  if (!(e instanceof Error)) return "Unexpected fault";
  return `${e.name}: ${e.message.split(/\r?\nparams:/)[0]}`;
}
