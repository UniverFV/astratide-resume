import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) =>
    (f.parentPath + "/" + f.name).replaceAll("\\", "/").replace(/^dist\//, ""),
  )
  .filter((f) =>
    /^(index\.html|app\.webmanifest|assets\/[\w.-]+\.(js|mjs|css)|previews\/[\w.-]+\.webp|brand\/[\w.-]+\.(svg|png)|pdf-assets\/(cmaps|standard_fonts)\/[\w.-]+\.(bcmap|ttf|pfb))$/.test(
      f,
    ),
  )
  .sort();
const html = readFileSync("dist/index.html", "utf8");
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("dist/" + f));
const worker = readFileSync("scripts/worker.js", "utf8");
const version = hash.update(worker).digest("hex").slice(0, 16);
const core = files.filter(
  (f) =>
    html.includes(f) ||
    [
      "index.html",
      "brand/mark.svg",
      "brand/icon-512.png",
      "brand/icon-256.png",
    ].includes(f),
);
if (!core.some((f) => f.endsWith(".js"))) throw Error("missing entry");
writeFileSync(
  "dist/sw.js",
  "const config=" + JSON.stringify({ files, core, version }) + ";\n" + worker,
);
