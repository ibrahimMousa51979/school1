import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev/preview proxy: the frontend calls /api on its own origin and Vite
// forwards to the backend on 3100. This removes CORS and wrong-address
// "Network Error" failures when opening via localhost or a LAN IP.
const proxy = {
  "/api": { target: "http://127.0.0.1:3100", changeOrigin: true, rewrite: (path) => path.replace(/^\/api/, "") },
  "/socket.io": { target: "http://127.0.0.1:3100", changeOrigin: true, ws: true },
};
export default defineConfig({
  plugins: [react()],
  server: { host: "0.0.0.0", port: 3000, allowedHosts: "all", proxy },
  preview: { host: "0.0.0.0", port: 3000, proxy },
});
