import { examples } from "./examples.ts";
import {
  uid,
  labels,
  project,
  type ResumeTemplate,
  type ResumeEntry,
  type ResumeSection,
  type Kind,
  type Project,
} from "./model.ts";
const base: ResumeTemplate = {
  id: "academic",
  rev: 1,
  layout: {
    page: "A4",
    dual: false,
    left: 32,
    side: 0,
    profile: "top",
    margin: [34, 40, 34, 40],
    gap: 18,
    slots: ["skill", "award"],
    date: "right",
    pagination: "single",
  },
  style: {
    cn: "Microsoft YaHei",
    en: "Arial",
    size: 10.5,
    heading: 14,
    weight: 400,
    line: 1.6,
    paragraph: 3,
    space: 15,
    accent: "#205484",
    ink: "#253244",
    background: "#eef4fc",
    align: "left",
    rule: true,
    photo: "right",
    width: 57,
    decoration: "bar",
  },
};
export type Registration = {
  label: string;
  description: string;
  language: "zh" | "en";
  template: ResumeTemplate;
  source: {
    author: string;
    license: string;
    version: string;
    url: string;
    modified: boolean;
    changes: string;
    notice: string;
  };
};
const source = {
  author: "Astratide Resume contributors",
  license: "MIT",
  version: "3.0.0",
  url: "src/core/catalog.ts",
  modified: false,
  changes: "原创",
  notice: "Copyright 2026 Astratide Resume contributors",
};
export const catalog: Registration[] = [
  {
    source,
    label: "科研学术",
    description: "紧凑单栏 · 学术与技术",
    language: "zh",
    template: {
      ...base,
      rev: 2,
      style: { ...base.style, line: 1.47, space: 13 },
    },
  },
  {
    source,
    label: "现代双栏",
    description: "侧栏分区 · 专业求职",
    language: "zh",
    template: {
      ...base,
      id: "modern",
      layout: {
        ...base.layout,
        dual: true,
        profile: "side",
        margin: [28, 28, 28, 28],
      },
      style: {
        ...base.style,
        size: 11.5,
        heading: 15,
        accent: "#116960",
        background: "#e4f3ef",
        rule: false,
        decoration: "plain",
        photo: "left",
        space: 19,
      },
    },
  },
  {
    source,
    label: "极简英文",
    description: "黑白单栏 · English CV",
    language: "en",
    template: {
      ...base,
      id: "minimal",
      layout: { ...base.layout, margin: [42, 48, 42, 48] },
      style: {
        ...base.style,
        accent: "#202020",
        ink: "#252525",
        en: "Georgia",
        align: "center",
        line: 1.42,
        size: 11,
        heading: 12,
        space: 18,
        photo: "none",
        decoration: "caps",
      },
    },
  },
];
function design(
  id: string,
  label: string,
  description: string,
  style: Partial<ResumeTemplate["style"]>,
  layout: Partial<ResumeTemplate["layout"]> = {},
) {
  catalog.push({
    label,
    description,
    language: "zh",
    source,
    template: {
      ...base,
      id,
      layout: { ...base.layout, ...layout },
      style: { ...base.style, ...style },
    },
  });
}
design("classic", "经典求职", "企业求职 · 通用实习", {
  decoration: "plain",
  header: "center",
  accent: "#243853",
  size: 11,
  space: 16,
  shape: "square",
});
design("tech", "技术工程", "研发 · 工程与算法", {
  decoration: "margin",
  header: "stripe",
  accent: "#145448",
  rule: false,
  space: 17,
  size: 11.5,
});
design(
  "business",
  "商务专业",
  "运营 · 咨询与管理",
  {
    header: "banner",
    decoration: "plain",
    accent: "#293b55",
    en: "Georgia",
    thickness: 1.5,
    space: 16,
  },
  { margin: [26, 36, 28, 36] },
);
design(
  "campus",
  "应届毕业生",
  "校招 · 校园实践",
  {
    decoration: "band",
    header: "split",
    shape: "circle",
    accent: "#315787",
    rule: false,
    space: 17,
  },
  { dual: true, left: 66, side: 1, slots: ["award", "skill"], gap: 15 },
);
design(
  "creative",
  "创意设计",
  "设计 · 传媒与策划",
  {
    header: "stripe",
    decoration: "tag",
    shape: "circle",
    accent: "#834334",
    rule: false,
    background: "#faf0e6",
    heading: 14,
    size: 11.5,
    space: 19,
  },
  { dual: true, left: 62, side: 1, profile: "side", margin: [28, 30, 28, 30] },
);
export const label = (id: string) =>
  catalog.find((r) => r.template.id === id)?.label ??
  (id === "reconstructed" ? "重建初稿" : "个人模板 · " + id.slice(0, 5));
export function applyTemplate(p: Project, id: string) {
  if (!p.templates.some((t) => t.id === id)) {
    const r = catalog.find((r) => r.template.id === id);
    if (!r) throw Error("未知模板");
    p.templates.push(structuredClone(r.template));
  }
  p.doc.templateId = id;
}
export function entry(
  title = "",
  date = "",
  place = "",
  rich = "<p></p>",
  simple = false,
): ResumeEntry {
  const fields: ResumeEntry["fields"] = simple
    ? []
    : [
        { role: "title", value: title },
        { role: "date", value: date },
        { role: "place", value: place },
      ];
  return {
    id: uid(),
    fields: [...fields, { role: "rich" as const, value: rich }].map((f) => ({
      ...f,
      fid: uid(),
    })),
  };
}
export function section(
  kind: Kind,
  title = labels[kind],
  ...items: ResumeEntry[]
): ResumeSection {
  return {
    id: uid(),
    kind,
    title,
    hidden: false,
    items: items.length ? items : [entry()],
  };
}

export function exampleContent(id: string) {
  const { sections, ...profile } = examples[id];
  return {
    profile,
    sections: sections.map(([kind, title, ...rows]) =>
      section(
        kind,
        title,
        ...rows.map((row) => {
          if (typeof row === "string")
            return entry("", "", "", "<p>" + row + "</p>", true);
          const [label, date, place, text] = row;
          return entry(
            label,
            date,
            place,
            text.startsWith("<ul>") ? text : "<p>" + text + "</p>",
          );
        }),
      ),
    ),
  };
}
export function create(id = "academic", blank = false): Project {
  const r = catalog.find((r) => r.template.id === id)!;
  const { profile, sections } = blank
    ? { profile: { name: "", role: "", contact: "" }, sections: [] }
    : exampleContent(id);
  return project.parse({
    version: 2,
    rev: 0,
    doc: {
      pages: { mode: "multi", scale: 100 },
      id: uid(),
      name: blank ? "未命名简历" : profile.name + " · " + r.label,
      created: Date.now(),
      updated: Date.now(),
      profile,
      sections,
      templateId: id,
      locale: r.language,
    },
    templates: [r.template],
    maps: [],
    assets: {},
  });
}
