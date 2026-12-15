import type { Project } from "./model.ts";
export function signature(p: Project) {
  const raw = JSON.stringify(
    [p.doc.profile, p.doc.sections, p.templates],
    (k, v) => (k === "fid" || k === "id" ? undefined : v),
  );
  let n = 2166136261;
  for (let i = 0; i < raw.length; i++)
    n = Math.imul(n ^ raw.charCodeAt(i), 16777619);
  return [
    p.doc.sections.length,
    p.doc.sections.reduce((n, s) => n + s.items.length, 0),
    raw.length,
    n,
  ].join("-");
}
