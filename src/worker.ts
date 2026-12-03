/**
 * The Worker's entry: Astro serves every request, and the weekly cron (see `triggers` in
 * wrangler.jsonc) gathers Insights.
 */
import { handle } from "@astrojs/cloudflare/handler";
import { gatherInsights } from "./insights/gather";
import { faultSummary } from "./lib/fault";

export default {
  fetch: handle,
  async scheduled(controller, _env, ctx) {
    const today = new Date(controller.scheduledTime).toISOString().slice(0, 10);
    ctx.waitUntil(
      gatherInsights(today).then(
        ({ snapshots }) => console.log(`Insights: ${snapshots} couple snapshot(s) for ${today}.`),
        (e) => console.error("Insights failed", faultSummary(e)),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
