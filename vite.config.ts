import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Matches https://arghya-io.github.io/links/
export default defineConfig({
  plugins: [react()],
  base: "/links/",
});
