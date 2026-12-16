import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
writeFileSync(
  new URL("./dashboard.mjs", import.meta.url),
  "// Generated from admin.html by build-admin.mjs\nexport const dashboard = " +
    JSON.stringify(
      read("./admin.html").replace(
        "LOGO_HERE",
        read("../../public/brand/mark.svg"),
      ),
    ) +
    ";\n",
);
