import { readdirSync, statSync, lstatSync } from "node:fs";
for (const name of readdirSync("dist", { recursive: true })) {
  const f = "dist/" + name;
  if (lstatSync(f).isSymbolicLink()) throw Error("symlink");
  if (
    statSync(f).isFile() &&
    !/^(sw\.js|app\.webmanifest|index\.html|THIRD_PARTY_NOTICES\.txt|previews\/[a-z]+(?:-320|-480|-560)?\.webp|brand\/[\w-]+\.(svg|png)|assets\/[\w.-]+\.(js|mjs|css)|pdf-assets\/(cmaps|standard_fonts)\/(LICENSE[\w.]*|[\w.-]+\.(bcmap|ttf|pfb)))$/.test(
      name.replaceAll("\\", "/"),
    )
  )
    throw Error(f);
}
for (const f of ["brand/favicon.svg", "index.html", "THIRD_PARTY_NOTICES.txt"])
  statSync("dist/" + f);
