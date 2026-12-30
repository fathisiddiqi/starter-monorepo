import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// The blog is its own site, deployed apart from apps/web.
export default defineConfig({
  site: "https://blog.example.com",
  trailingSlash: "never",
  build: {
    // [slug].astro builds <slug>.html, served at /<slug> without a trailing
    // slash.
    format: "file",
  },
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
