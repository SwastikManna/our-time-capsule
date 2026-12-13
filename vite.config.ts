import fs from "fs";
import path from "path";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { componentTagger } from "lovable-tagger";

// Images that were uploaded to the repo root (instead of /public) are published at clean, stable URLs.
// Left side: file in the repo root. Right side: the URL it is served at.
const ROOT_ASSETS: Record<string, string> = {
  "favicon.ico": "favicon.ico",
  "favicon.png": "favicon.png",
  "favicon-16.png": "favicon-16.png",
  "favicon-32.png": "favicon-32.png",
  "favicon-192.png": "favicon-192.png",
  "apple-touch-icon.png": "apple-touch-icon.png",
  "splash.jpg": "splash.jpg",
  "splash-logo.png": "splash-logo.png",
  "Starry Sunset Over the City in Bloom.png": "landing-bg.png",
  "capsule-hero.jpg": "capsule-hero.jpg",
};

const MIME: Record<string, string> = {
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function rootAssets(): Plugin {
  return {
    name: "root-assets",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let url = "";
        try {
          url = decodeURIComponent((req.url ?? "").split("?")[0]);
        } catch {
          next();
          return;
        }
        const entry = Object.entries(ROOT_ASSETS).find(([, publicName]) => `/${publicName}` === url);
        if (!entry) {
          next();
          return;
        }
        const file = path.resolve(__dirname, entry[0]);
        if (!fs.existsSync(file)) {
          next();
          return;
        }
        res.setHeader("Content-Type", MIME[path.extname(entry[1])] ?? "application/octet-stream");
        res.end(fs.readFileSync(file));
      });
    },
    generateBundle() {
      for (const [source, publicName] of Object.entries(ROOT_ASSETS)) {
        const file = path.resolve(__dirname, source);
        if (fs.existsSync(file)) {
          this.emitFile({ type: "asset", fileName: publicName, source: fs.readFileSync(file) });
        }
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), rootAssets(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
