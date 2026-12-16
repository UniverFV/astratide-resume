import { defineConfig } from "vite";
import { resolve, relative, isAbsolute } from "node:path";
import { cpSync, realpathSync, existsSync } from "node:fs";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  base: "./",
  optimizeDeps: { include: ["pdfjs-dist/build/pdf.mjs"] },
  plugins: [
    tailwind(),
    {
      name: "local-source-boundary",
      configureServer(server) {
        const root = realpathSync(server.config.root);
        server.middlewares.use((req, res, next) => {
          const deny = () => {
            res.statusCode = 403;
            res.end("Forbidden");
          };
          try {
            const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
            if (path === "/feedback" && req.method === "POST") return next();
            if (/^\/(?:@vite\/client|@vite\/env|@id\/[^/]+)$/.test(path))
              return next();
            const file = resolve(root, "." + path);
            const local = relative(
              root,
              existsSync(file) ? realpathSync(file) : file,
            ).replaceAll("\\", "/");
            if (
              isAbsolute(local) ||
              !/^(?:$|index\.html$|(?:src|node_modules|brand|previews|pdf-assets)\/)/.test(
                local,
              )
            )
              return deny();
            next();
          } catch {
            deny();
          }
        });
      },
    },
    {
      name: "pdf-local",
      configResolved() {
        for (const n of ["cmaps", "standard_fonts"])
          cpSync("node_modules/pdfjs-dist/" + n, "public/pdf-assets/" + n, {
            recursive: true,
            force: false,
          });
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/")) {
            if (/react-dom|scheduler/.test(id)) return "react";
            if (id.includes("/zod/")) return "schema";
          }
        },
      },
    },
  },
  server: {
    proxy: {
      "^/feedback$": { target: "http://127.0.0.1:8789", changeOrigin: true },
    },
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    fs: {
      deny: [
        "**/.env*",
        "**/.npmrc",
        "**/docs/**",
        "**/tests/**",
        "**/scripts/**",
        "**/*.log",
        "**/*.backup.json",
        "**/user-samples/**",
        "**/tmp/**",
        "**/AGENTS.md",
        "**/.git/**",
        "**/experiments/**",
        "**/artifacts/**",
        "**/backups/**",
        "**/releases/**",
        "**/temp/**",
        "**/logs/**",
        "**/private/**",
        "**/*.{pdf,docx,key,pem}",
      ],
    },
    watch: { ignored: ["**/experiments/**", "**/artifacts/**", "**/temp/**"] },
  },
});
