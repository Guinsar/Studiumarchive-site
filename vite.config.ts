import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// L'aperçu affiché par WhatsApp ou Facebook exige une adresse d'image complète.
// Vercel fournit le nom du site au moment de la compilation.
const siteHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const sharePreview: Plugin = {
  name: "share-preview",
  transformIndexHtml: () =>
    siteHost
      ? ["og:image", "twitter:image"].map((property) => ({
          tag: "meta",
          attrs: { property, content: `https://${siteHost}/apercu.png` },
          injectTo: "head" as const,
        }))
      : [],
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    sharePreview,
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
