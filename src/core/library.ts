import { z } from "zod";
import {
  current,
  template,
  uid,
  bindingFor,
  type Project,
  type ResumeTemplate,
} from "./model.ts";
import { create, catalog, exampleContent } from "./catalog.ts";
export const personal = z
  .strictObject({
    version: z.literal(1),
    id: z.uuid(),
    created: z.number(),
    updated: z.number(),
    name: z.string().trim().min(1).max(60),
    description: z.string().max(180),
    origin: z.enum(["personal", "builtin", "imported", "docx", "pdf"]),
    base: z.string().refine((id) => catalog.some((r) => r.template.id === id)),
    template,
  })
  .refine((x) => x.id === x.template.id);
export type Personal = z.infer<typeof personal>;
export function projectStyle(
  p: Project,
  name: string,
  description = "",
  existing?: Personal,
  base?: Personal["base"],
): Personal {
  const t = current(p),
    id = existing?.id ?? uid(),
    now = Date.now();
  const rules = [...(t.rules ?? [])];
  for (const s of p.doc.sections) {
    const b = bindingFor(p, s.id);
    if (!b) continue;
    const { sectionId, ...style } = b;
    const index = p.doc.sections.filter((x) => x.kind === s.kind).indexOf(s);
    const match = rules.findIndex(
      (r) => r.kind === s.kind && r.index === index,
    );
    rules[match < 0 ? rules.length : match] = { ...style, kind: s.kind, index };
  }
  return personal.parse({
    id,
    version: 1,
    name,
    description,
    created: existing?.created ?? now,
    updated: now,
    origin:
      existing?.origin ??
      (t.id === "reconstructed" ? "imported" : base ? "builtin" : "personal"),
    base:
      existing?.base ??
      base ??
      (catalog.find((r) => r.template.id === t.id)?.template.id || "academic"),
    template: {
      ...t,
      style: {
        ...t.style,
        ...(p.doc.positions?.[t.id]
          ? { placement: p.doc.positions[t.id] }
          : {}),
      },
      id,
      rules,
      rev: (existing?.template.rev ?? 0) + 1,
    },
  });
}
export function install(p: Project, t: ResumeTemplate) {
  const i = p.templates.findIndex((x) => x.id === t.id);
  if (i < 0) p.templates.push(structuredClone(t));
  else p.templates[i] = structuredClone(t);
  p.maps = p.maps.filter((m) => m.templateId !== t.id);
  p.doc.templateId = t.id;
}
export function sample(x: Personal) {
  const p = create(x.base, true);
  Object.assign(p.doc, exampleContent("personal"), { locale: "zh" });
  p.templates = [];
  install(p, x.template);
  p.doc.name = x.name + " · 简历";
  return p;
}
