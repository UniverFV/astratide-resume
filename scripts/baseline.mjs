import { create, catalog } from "../src/core/catalog.ts";
import { signature } from "../src/core/signature.ts";
import { writeFileSync } from "node:fs";
writeFileSync(
  "src/core/expected.json",
  JSON.stringify(
    Object.fromEntries(
      catalog.map(({ template: t }) => [t.id, signature(create(t.id))]),
    ),
    null,
    2,
  ) + "\n",
);
