import { z } from "zod";
export const uid = () => crypto.randomUUID();
const id = z
  .string()
  .regex(/^[\w-]{1,80}$/)
  .refine((x) => !(x in Object.prototype));
const text = z.string().max(200000);
const color = z.string().regex(/^#[\da-f]{6}$/i);
const num = (lo: number, hi: number) => z.number().min(lo).max(hi);
const align = z.enum(["left", "center", "right"]);
export const cn = ["Microsoft YaHei", "SimSun", "KaiTi", "SimHei"] as const;
export const en = ["Arial", "Georgia", "Times New Roman", "Calibri"] as const;
export const labels = {
  education: "教育背景",
  research: "科研经历",
  project: "项目经历",
  work: "工作经历",
  internship: "实习经历",
  skill: "专业技能",
  award: "荣誉奖项",
  publication: "学术成果",
  custom: "自定义模块",
};
export type Kind = keyof typeof labels;
const kind = z.enum(Object.keys(labels) as Kind[]);
const typography = z.strictObject({
  cn: z.enum(cn).optional(),
  en: z.enum(en).optional(),
  ink: color.optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strike: z.boolean().optional(),
});
const local = typography.extend({
  size: num(8, 36).optional(),
  align: align.optional(),
});
export type Local = z.infer<typeof local>;
const field = z.strictObject({
  ...typography.shape,
  fid: id.optional(),
  label: z.string().max(60).optional(),
  hidden: z.boolean().optional(),
  align: align.optional(),
  size: num(8, 36).optional(),
  slot: z.enum(["start", "middle", "end", "full"]).optional(),
  role: z.enum(["title", "date", "place", "rich"]),
  value: text,
});
const entry = z.strictObject({
  id,
  breakBefore: z.boolean().optional(),
  fields: z
    .array(field)
    .refine((a) => new Set(a.map((f) => f.fid ?? f.role)).size === a.length),
});
const section = z.strictObject({
  titleStyle: local.optional(),
  id,
  kind,
  title: text,
  hidden: z.boolean().default(false),
  items: z.array(entry),
  breakBefore: z.boolean().optional(),
});
export const roles = [
  "avatar",
  "content",
  "logo",
  "decoration",
  "background",
  "unknown",
] as const;
export type Role = (typeof roles)[number];
const graphic = z.strictObject({
  key: id,
  role: z.enum(roles),
  position: z.enum(["start", "end", "top", "bottom", "hidden"]),
  width: num(12, 540),
  height: num(12, 780),
  x: num(0, 100),
  y: num(0, 100),
  zoom: num(1, 10),
});
export type Graphic = z.infer<typeof graphic>;
const placement = z.strictObject({
  anchor: num(0, 8).int(),
  dx: num(-6, 6),
  dy: num(-6, 6),
  width: num(24, 100),
});
export type Placement = z.infer<typeof placement>;
const frame = z
  .strictObject({
    turn: num(0, 3).int(),
    x: num(0, 1),
    y: num(0, 1),
    w: num(0.0001, 1),
    h: num(0.0001, 1),
  })
  .refine((f) => f.x + f.w <= 1.00001 && f.y + f.h <= 1.00001);
export type Frame = z.infer<typeof frame>;
const doc = z.strictObject({
  pages: z
    .strictObject({ mode: z.enum(["single", "multi"]), scale: num(30, 125) })
    .optional(),
  positions: z.record(id, placement).optional(),
  id,
  name: text,
  created: z.number(),
  updated: z.number(),
  profile: z.strictObject({
    styles: z
      .strictObject({
        name: local.optional(),
        role: local.optional(),
        contact: local.optional(),
      })
      .optional(),
    lines: z
      .array(
        z.strictObject({
          key: z.enum(["name", "role", "contact"]),
          hidden: z.boolean().optional(),
          align: align.optional(),
        }),
      )
      .refine((a) => new Set(a.map((x) => x.key)).size === a.length)
      .optional(),
    name: text,
    role: text,
    contact: text,
    photo: id.optional(),
    frame: frame.optional(),
    crop: z
      .strictObject({ x: num(0, 100), y: num(0, 100), zoom: num(1, 10) })
      .optional(),
  }),
  graphics: z.array(graphic).optional(),
  sections: z.array(section),
  templateId: id,
  locale: z.enum(["zh", "en"]).default("zh"),
});
const layout = z.strictObject({
  page: z.literal("A4"),
  margin: z.tuple([num(0, 90), num(0, 90), num(0, 90), num(0, 90)]),
  dual: z.boolean(),
  left: num(20, 80),
  gap: num(0, 40),
  side: z.union([z.literal(0), z.literal(1)]),
  profile: z.enum(["top", "side"]),
  slots: z.array(kind),
  date: z.enum(["right", "inline"]),
  pagination: z.literal("single"),
});
const style = z.strictObject({
  placement: placement.optional(),
  cn: z.enum(cn),
  en: z.enum(en),
  size: num(8, 20),
  heading: num(9, 32),
  weight: num(300, 800),
  line: num(1.15, 2.5),
  paragraph: num(0, 24),
  entryGap: num(0, 24).optional(),
  space: num(0, 40),
  accent: color,
  ink: color,
  background: color,
  align,
  rule: z.boolean(),
  photo: z.enum(["left", "right", "none"]),
  width: num(24, 100),
  decoration: z.enum([
    "bar",
    "plain",
    "caps",
    "band",
    "outline",
    "margin",
    "tag",
  ]),
  header: z.enum(["basic", "stripe", "banner", "center", "split"]).optional(),
  height: num(24, 140).optional(),
  edge: color.optional(),
  border: num(0, 6).optional(),
  fit: z.enum(["contain", "cover"]).optional(),
  shape: z.enum(["circle", "square", "natural", "rounded"]).optional(),
  thickness: num(0.25, 4).optional(),
  ruleColor: color.optional(),
});
const templateBase = z.strictObject({
  id,
  rev: z.number().int().positive(),
  layout,
  style,
});
const binding = z.strictObject({
  body: typography.optional(),
  titleFont: typography.optional(),
  leading: num(1, 3).optional(),
  sectionId: id,
  pad: num(0, 16).optional(),
  fill: color.optional(),
  track: z.enum(["main", "side", "top"]).optional(),
  accent: color.optional(),
  heading: num(9, 32).optional(),
  space: num(0, 40).optional(),
  size: num(8, 20).optional(),
});
const rule = binding
  .omit({ sectionId: true })
  .extend({ kind, index: z.number().int().nonnegative() });
export const template = templateBase.extend({
  rules: z.array(rule).optional(),
});
const mapping = z.strictObject({ templateId: id, bindings: z.array(binding) });
export const evidence = z.strictObject({
  confidence: num(0, 1).nullable(),
  unmapped: z.array(text),
  uncertain: z.array(text),
  fonts: z.array(text),
  layout: z.array(text),
  warnings: z.array(text),
  errors: z.array(text),
  corrections: z.array(text),
});
export const irSchema = z.looseObject({
  v: z.literal(1),
  format: z.enum(["docx", "pdf"]),
  pages: z.array(
    z.object({
      size: z.tuple([z.number(), z.number()]),
      estimated: z.boolean(),
    }),
  ),
  elements: z.array(
    z.looseObject({
      id,
      page: z.number().int(),
      order: z.number(),
      type: text,
      source: text,
      box: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
      text: text.optional(),
      confidence: num(0, 1).optional(),
      attrs: z
        .record(z.string(), z.union([text, z.number(), z.boolean()]))
        .optional(),
    }),
  ),
  issues: z.array(text),
});
export const project = z
  .strictObject({
    version: z.literal(2),
    rev: z.number().int().nonnegative(),
    doc,
    templates: z.array(template),
    maps: z.array(mapping),
    assets: z.record(
      id,
      z
        .string()
        .max(4000000)
        .regex(/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+=*$/),
    ),
    diagnostics: evidence.optional(),
  })
  .refine((p) => {
    const ss = p.doc.sections,
      ts = p.templates.map((t) => t.id);
    const unique = (a: string[]) => new Set(a).size === a.length;
    return (
      unique(ss.flatMap((s) => [s.id, ...s.items.map((e) => e.id)])) &&
      unique(ts) &&
      ts.includes(p.doc.templateId) &&
      unique(p.maps.map((m) => m.templateId)) &&
      p.maps.every(
        (m) =>
          ts.includes(m.templateId) &&
          unique(m.bindings.map((b) => b.sectionId)) &&
          m.bindings.every((b) => ss.some((s) => s.id === b.sectionId)),
      ) &&
      (p.doc.graphics ?? []).every((g) => Object.hasOwn(p.assets, g.key)) &&
      (!p.doc.profile.photo || Object.hasOwn(p.assets, p.doc.profile.photo))
    );
  }, "引用失效或重复");
export type ResumeDocument = z.infer<typeof doc>;
export type ResumeSection = z.infer<typeof section>;
export type ResumeEntry = z.infer<typeof entry>;
export type ResumeField = z.infer<typeof field>;
export type ResumeTemplate = z.infer<typeof template>;
export type ResumeLayout = z.infer<typeof layout>;
export type ResumeStyle = z.infer<typeof style>;
export type TemplateMapping = z.infer<typeof mapping>;
export type Binding = z.infer<typeof binding>;
export type DocumentIR = z.infer<typeof irSchema>;
export type Project = z.infer<typeof project>;
export function migrate(raw: unknown) {
  if (
    raw &&
    typeof raw === "object" &&
    "version" in raw &&
    raw.version === 1 &&
    "template" in raw
  ) {
    const { template, ...rest } = raw;
    return project.parse({
      ...rest,
      version: 2,
      templates: [template],
      maps: [],
    });
  }
  return project.parse(raw);
}
export const current = (p: Project) =>
  p.templates.find((t) => t.id === p.doc.templateId)!;
export const direct = (p: Project, s: string) =>
  p.maps
    .find((m) => m.templateId === p.doc.templateId)
    ?.bindings.find((b) => b.sectionId === s);
export function bindingFor(p: Project, id: string) {
  const s = p.doc.sections.find((a) => a.id === id);
  if (!s) return;
  const index = p.doc.sections.filter((a) => a.kind === s.kind).indexOf(s);
  const rule = current(p).rules?.find(
    (r) => r.kind === s.kind && r.index === index,
  );
  const own = direct(p, id);
  return rule || own ? { sectionId: id, ...rule, ...own } : undefined;
}
export function bind(
  p: Project,
  s: string,
  changes: Partial<Omit<Binding, "sectionId">>,
) {
  let m = p.maps.find((m) => m.templateId === p.doc.templateId);
  if (!m) {
    m = { templateId: p.doc.templateId, bindings: [] };
    p.maps.push(m);
  }
  const b = direct(p, s);
  if (b) Object.assign(b, changes);
  else m.bindings.push({ sectionId: s, ...changes });
}
export function track(p: Project, s: ResumeSection) {
  const l = current(p).layout;
  return l.dual
    ? (bindingFor(p, s.id)?.track ??
        (l.slots.includes(s.kind) ? "side" : "main"))
    : "main";
}
export function remove(p: Project, id: string) {
  p.doc.sections = p.doc.sections.filter((s) => s.id !== id);
  for (const m of p.maps)
    m.bindings = m.bindings.filter((b) => b.sectionId !== id);
}
