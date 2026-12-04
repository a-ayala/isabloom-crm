// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  // Gallery photos are shrunk in the browser and served from R2 as they are, so no Cloudflare Images binding is needed.
  // The end-to-end tests keep their own local database (E2E_STATE), apart from the one used in development.
  adapter: cloudflare({
    imageService: "passthrough",
    ...(process.env.E2E_STATE ? { persistState: { path: process.env.E2E_STATE } } : {}),
  }),
  integrations: [react()],
  // Cloudflare Access handles sign-in, so Astro sessions (and their KV binding) are not needed.
  session: false,
  // Gallery photos go up one per request, each at most 15 MB (checkPhotoFile), so an action takes up to 16 MB.
  security: { actionBodySizeLimit: 16 * 1024 * 1024 },
  vite: {
    plugins: [tailwindcss()],
    // Icons render on the server through React. Bundling lucide-react with React up front stops a
    // cold dev server finding it mid-request and loading a second copy of React (an "invalid hook call").
    ssr: { optimizeDeps: { include: ["lucide-react"] } },
  },
});
