import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
const sources = JSON.parse(readFileSync("src/core/sources.json", "utf8"));
const lines = [
  readFileSync("LICENSE", "utf8"),
  ...sources.builtins.map((x) =>
    [x.id, x.name, x.version, x.license, x.notice, x.assets].join(" · "),
  ),
];
for (const [path, info] of Object.entries(packages)) {
  if (!path || info.dev || path.includes("@napi-rs/")) continue;
  if (!info.license || /GPL/.test(info.license))
    throw Error(path + " needs review");
  const files = readdirSync(path).filter((x) =>
    /^(licen[sc]e|notice)/i.test(x),
  );
  if (!files.length) throw Error("missing notice " + path);
  lines.push(
    path + " " + info.version + " " + info.license,
    ...files.map((x) => readFileSync(path + "/" + x, "utf8")),
  );
}
writeFileSync("dist/THIRD_PARTY_NOTICES.txt", lines.join("\n\n"));
