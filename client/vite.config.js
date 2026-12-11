import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const api = loadEnv(mode, ".", "VITE_").VITE_API_URL || "";
  return {
    plugins: [
      react(),
      {
        // Opens the connection to the server while the page is still loading
        name: "connect-to-server-early",
        transformIndexHtml() {
          if (!/^https?:\/\//.test(api)) return [];
          return [{ tag: "link", attrs: { rel: "preconnect", href: new URL(api).origin, crossorigin: "" }, injectTo: "head-prepend" }];
        },
      },
    ],
  };
});
