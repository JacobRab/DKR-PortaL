import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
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
