import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  define: {
    "process.env.IS_PREACT": JSON.stringify("false"),
    // mathjax-full otherwise does eval("require")("package.json") to find its version
    PACKAGE_VERSION: JSON.stringify("3.2.1"),
  },
  server: { port: 5173, strictPort: true },
});
