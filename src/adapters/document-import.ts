import { z } from "zod";
import {
  labels,
  bind,
  project,
  evidence,
  type DocumentIR,
  type Project,
  type ResumeTemplate,
  type ResumeDocument,
  type Kind,
} from "../core/model.ts";
import { create, entry, section } from "../core/catalog.ts";
export interface DocumentParser {
  parse(input: ArrayBuffer, signal: AbortSignal): Promise<DocumentIR>;
}
export interface TemplateReconstructionEngine {
  reconstruct(ir: DocumentIR, signal: AbortSignal): Promise<ImportResult>;
}
export type ImportResult = {
  document: ResumeDocument;
  template: ResumeTemplate;
  diagnostics: z.infer<typeof evidence>;
  correctionMetadata: {
    mode: "auto" | "corrected";
    actions: unknown[];
    source: unknown;
  };
  project: Project;
};
const item = z.object({
  text: z.string(),
  date: z.string().optional(),
  role: z.string().optional(),
});
const legacy = z.object({
  template: z.object({
    v: z.literal(2),
    columns: z.number().array().min(1).max(2),
    margin: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    gap: z.number(),
    background: z.string().nullable().array(),
    slots: z.array(
      z.object({
        track: z.number(),
        style: z
          .object({
            size: z.number().optional(),
            ink: z.string().optional(),
            before: z.number().optional(),
          })
          .optional(),
      }),
    ),
    style: z.object({
      size: z.number(),
      heading: z.number(),
      line: z.number(),
      accent: z.string(),
      ink: z.string(),
      font: z.string(),
      before: z.number(),
      after: z.number(),
      rule: z.number(),
    }),
  }),
  document: z.object({
    sections: z.array(
      z.object({ kind: z.string(), title: z.string(), items: item.array() }),
    ),
    images: z.string().array().default([]),
  }),
  analysis: z.object({
    uncertain: z.unknown().array(),
    unassigned: z.unknown().array(),
  }),
  corrections: z.unknown().array().default([]),
});
const escape = (s: string) =>
  "<p>" +
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;") +
  "</p>";
const strings = (list: unknown[]) =>
  list.map((x) => (typeof x === "string" ? x : JSON.stringify(x)));
// Only for local Phase 1.6 snapshots. Raw evidence stays outside of the template.
export function convert(raw: unknown, live = false): ImportResult {
  const x = z
    .object({
      model: z.unknown().optional(),
      state: z.unknown().optional(),
      ir: z
        .object({
          issues: z.unknown().array(),
          elements: z.array(z.looseObject({ id: z.string() })),
        })
        .optional(),
    })
    .parse(raw);
  const m = legacy.parse(x.state ?? x.model),
    t = m.template,
    s = t.style;
  const p = create("academic", true),
    r = p.templates[0],
    side = t.columns[0] < 0.5 ? 0 : 1;
  r.id = p.doc.templateId = "reconstructed";
  p.doc.name = "实验重建 · " + (x.state ? "已校对" : "自动稿");
  Object.assign(r.layout, {
    margin: t.margin,
    dual: t.columns.length === 2,
    left: t.columns.length === 2 ? t.columns[0] * 100 : 32,
    side,
    gap: t.gap,
    slots: [],
  });
  Object.assign(r.style, {
    size: s.size,
    heading: s.heading,
    accent: s.accent,
    ink: s.ink,
    line: s.line,
    paragraph: s.after,
    space: s.before,
    rule: !!s.rule,
    decoration: "plain",
    background: t.background[side] ?? "#ffffff",
  });
  const unmapped = strings(
    m.analysis.unassigned.map(
      (id) => x.ir?.elements.find((e) => e.id === id) ?? id,
    ),
  );
  const warnings = strings(x.ir?.issues ?? []);
  for (const [i, a] of m.document.sections.entries()) {
    if (a.kind === "profile" && !i) {
      p.doc.profile = {
        name: a.title,
        role: "",
        contact: a.items
          .map((b) => [b.text, b.date].filter(Boolean).join(" "))
          .join(" · "),
      };
      continue;
    }
    const known = Object.hasOwn(labels, a.kind);
    if (!known) warnings.push("转自定义模块 " + a.kind);
    const b = section(known ? (a.kind as Kind) : "custom", a.title);
    b.items = [];
    for (const line of a.items) {
      if (line.role === "entry" || line.date) {
        const it = entry(line.text, line.date);
        it.fields = it.fields.filter(
          (f) => f.role !== "place" && (line.date || f.role !== "date"),
        );
        b.items.push(it);
      } else {
        const body = b.items.at(-1)?.fields.find((f) => f.role === "rich");
        if (body && !live)
          body.value =
            (body.value === "<p></p>" ? "" : body.value) + escape(line.text);
        else b.items.push(entry("", "", "", escape(line.text), true));
      }
    }
    p.doc.sections.push(b);
    const slot = t.slots[i];
    if (!slot) unmapped.push(a.title);
    bind(p, b.id, {
      track:
        slot?.track === -1 ? "top" : slot?.track === side ? "side" : "main",
      heading: slot?.style?.size,
      accent: slot?.style?.ink,
      space: slot?.style?.before,
    });
  }
  m.document.images.forEach((data, i) => {
    p.assets["img" + i] = data;
    if (!live) unmapped.push("img" + i);
  });
  const diagnostics = {
    confidence: null,
    uncertain: strings(m.analysis.uncertain),
    unmapped,
    warnings,
    fonts: [s.font + " → Arial / Microsoft YaHei"],
    layout: ["按槽位转换，需复核间距与分栏"],
    errors: [],
    corrections: strings(m.corrections),
  };
  p.diagnostics = diagnostics;
  return {
    project: project.parse(p),
    document: p.doc,
    template: r,
    diagnostics,
    correctionMetadata: {
      mode: x.state ? "corrected" : "auto",
      actions: m.corrections,
      source: raw,
    },
  };
}
