import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Exercise-03 Render backend URL (no trailing slash).
const BACKEND_URL = "https://mern-fsd-34qe.onrender.com";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: BACKEND_URL,
        changeOrigin: true,
      },
    },
  },
});
