import { defineConfig, type PluginOption } from "vite";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { skybridge } from "skybridge/web";

export default defineConfig({
  plugins: [skybridge() as PluginOption, react()],
  root: __dirname,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
