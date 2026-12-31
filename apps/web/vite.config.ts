import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import { pagePlugins } from "./vite-plugins.ts";

export default defineConfig({
  plugins: [...pagePlugins(), cloudflare()],
});
