import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // @dkr/shared ships a dual build (see packages/shared/package.json "exports"): a real ESM
    // build for bundlers/browsers (what Vite resolves here) and a separate CommonJS build for
    // Node consumers (apps/api, via `require`). Explicitly including it in pre-bundling avoids
    // Vite's default "treat linked workspace packages as raw source" path — which otherwise
    // reloads it per source file on every change — and keeps it consistent with how every other
    // dependency in node_modules is optimized.
    include: ["@dkr/shared"],
  },
  server: {
    port: 5173,
    proxy: {
      // Same-origin from the browser's perspective in dev, so the httpOnly refresh cookie
      // works without SameSite=None/Secure cross-origin complications. Production should route
      // /api/* to the backend on the same domain as the web app for the same reason.
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
