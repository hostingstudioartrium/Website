import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  // The admin is served under /admin on the production domain, so assets are built for that path.
  base: "/admin/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // In development the admin calls the local Worker through this proxy, so no CORS setup is needed.
    proxy: {
      "/api": "http://127.0.0.1:8787",
    },
  },
});
