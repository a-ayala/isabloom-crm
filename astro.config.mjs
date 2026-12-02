// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  // Images live in Canva, so no Cloudflare Images binding is needed.
  adapter: cloudflare({ imageService: "passthrough" }),
  integrations: [react()],
  // Cloudflare Access handles sign-in, so Astro sessions (and their KV binding) are not needed.
  session: false,
  vite: { plugins: [tailwindcss()] },
});
