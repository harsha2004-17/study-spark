import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5173,
    strictPort: true,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/.netlify/functions": {
        target: "http://localhost:8888",
        changeOrigin: true,
      },
      "/api/admin": {
        target: "https://lrkpfyzzvuwesismnmgw.supabase.co/functions/v1/admin-api",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/admin/, ""),
        configure: (proxy) => {
          proxy.on("proxyRes", (proxyRes) => {
            const setCookie = proxyRes.headers["set-cookie"];
            if (Array.isArray(setCookie)) {
              proxyRes.headers["set-cookie"] = setCookie
                .filter((cookie) => cookie.trim().startsWith("qf_admin_session="))
                .map((cookie) =>
                  cookie
                    .replace(/;\s*Domain=[^;]*/gi, "")
                    .replace(/;\s*Secure/gi, "")
                );
            }
          });
        },
      },
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
