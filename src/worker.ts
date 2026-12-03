/**
 * The Worker's entry: Astro serves every request, and the weekly cron (see `triggers` in
 * wrangler.jsonc) gathers Insights.
 */
import { handle } from "@astrojs/cloudflare/handler";
import { gatherInsights } from "./insights/gather";

export default {
  fetch: handle,
  async scheduled(controller, _env, ctx) {
    const today = new Date(controller.scheduledTime).toISOString().slice(0, 10);
    ctx.waitUntil(
      gatherInsights(today).then(
        ({ snapshots }) => console.log(`Insights: ${snapshots} wedding snapshot(s) for ${today}.`),
        (e) => console.error("Insights failed", e),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
