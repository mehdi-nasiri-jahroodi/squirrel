import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";

// Everything the pages need without Cloudflare. The kitchen sink test starts Vite with these alone.
export function pagePlugins() {
  return [react(), svgr(), tailwindcss()];
}
