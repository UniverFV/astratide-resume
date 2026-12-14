import { partition, classify, refine } from "./structure";
const median = (a: number[]) =>
  a.filter(Number.isFinite).sort((a, b) => a - b)[
    Math.floor(a.filter(Number.isFinite).length / 2)
  ];
const color = (s: string) => (/^#[0-9a-f]{6}$/i.test(s) ? s : undefined);
const fontName = (s: string) =>
  [
    "Microsoft YaHei",
    "Arial",
    "Georgia",
    "SimSun",
    "Calibri",
    "Times New Roman",
  ].find((n) =>
    s
      ?.toLowerCase()
      .replaceAll(" ", "")
      .includes(n.toLowerCase().replaceAll(" ", "")),
  );
function kind(text: string) {
  for (let [k, re] of Object.entries({
    education: /教育|学历|educat/i,
    skill: /技能|skills/i,
    research: /科研|研究|research/i,
    work: /实习|工作|experience|work history|employment/i,
    project: /项目|project/i,
    award: /获奖|奖项|荣誉|award/i,
  }))
    if (re.test(text)) return k;
  return "custom";
}
export function build(
  ir: import("./structure").Evidence & {
    columns?: number[];
    margin?: number[];
    background?: string[];
  },
  mode = "E",
) {
  let candidates: any[] = [];
  let rows = ir.elements.filter((e) => e.text).map((e) => ({ ...e })),
    width = ir.pages[0].size[0],
    columns = ir.columns || [1],
    margin = ir.margin,
    background = ir.background || [],
    gap = 0;
  if (!rows.length) throw Error(ir.issues.join(" / ") || "没有可读内容");
  let size = median(rows.map((e) => e.size)) || 11;
  if (ir.format === "pdf") {
    // Fragment counts over-weight small labels and dates. Measure sustained prose.
    const prose = rows.filter((r) => !r.bold && r.text.length >= 24);
    const typical = median(prose.map((r) => r.size));
    if (prose.length >= 4 && typical > size && typical < size * 1.3)
      size = typical;
    ({ rows, columns, margin, gap, background, candidates } = partition(
      ir,
      rows,
      size,
      width,
    ));
  }
  // Combine adjacent display lines with identical emphasis in the same track.
  if (ir.format === "pdf")
    rows = rows.reduce((out: any[], r) => {
      let a = out.at(-1);
      if (
        a &&
        r.track === a.track &&
        a.page === r.page &&
        !r.date &&
        !a.date &&
        r.bold === a.bold &&
        !r.runs?.some((part: { bold?: boolean }) => part.bold !== r.bold) &&
        !a.runs?.some((part: { bold?: boolean }) => part.bold !== a.bold) &&
        r.size > 1.12 * size &&
        r.size === a.size &&
        a.ink === r.ink &&
        Math.abs(r.box[0] - a.box[0]) < size &&
        r.baseline - a.baseline < 2.2 * r.size
      ) {
        delete a.runs;
        a.text += " " + r.text;
        a.refs.push(...r.refs);
        a.ruleEvidence ||= r.ruleEvidence;
        a.lastBaseline = r.baseline;
        a.box = [
          a.box[0],
          a.box[1],
          Math.max(a.box[2], r.box[2]),
          r.box[1] + r.box[3] - a.box[1],
        ];
      } else out.push(r);
      return out;
    }, []);
  if (mode >= "C") rows = classify(rows, size, ir);
  // Inline labels keep the punctuation as part of the title, leaving a reversible boundary.
  rows = rows.flatMap((r, i) => {
    const pair =
      i &&
      !r.date &&
      /^((?:专业技能|教育背景|科研经历|项目经历|工作经历|实习经历|核心能力|skills|experience|education|projects|profile|summary|research|awards)\s*[:：])\s*(.+)$/i.exec(
        r.text,
      );
    if (!pair) return [r];
    return [
      { ...r, text: pair[1], role: "heading", heading: true, uncertain: true },
      { ...r, text: pair[2], role: "body", heading: false, uncertain: true },
    ];
  });
  let sections: any[] = [],
    slots = [],
    current: any,
    head: any[] = [],
    spacings = [],
    leading = [];
  for (let [i, r] of rows.entries()) {
    let title =
      mode >= "C"
        ? r.heading
        : i > 0 &&
          (r.level != null ||
            r.size > size * 1.12 ||
            (r.bold && r.text.length < 40));
    if (i === 0 || title || (columns.length > 1 && r.track !== current.track)) {
      let track = i === 0 ? -1 : Math.max(0, r.track);
      current = {
        id: "s" + i,
        kind: i ? kind(r.text) : "profile",
        track,
        title: r.text,
        items: [],
        start: i,
      };
      sections.push(current);
      slots.push({ kind: current.kind, track });
      if (i) head.push(r);
    } else {
      let last = current.items.at(-1),
        prev = rows[i - 1],
        dy = r.baseline - prev.baseline;
      if (
        mode === "B" &&
        last &&
        dy > 0 &&
        dy < size * 1.35 &&
        !/^[•◆\d]/.test(r.text)
      )
        last.text += (/[a-z]$/i.test(last.text) ? " " : "") + r.text;
      else current.items.push({ text: r.text, id: "b" + i });
      if (mode === "B" && last && dy > 0) leading.push(dy);
    }
    current.end = i;
    if (title && i > 1) spacings.push(r.baseline - rows[i - 1].baseline);
  }
  let h = head[0] || rows[0],
    body = rows.find((r) => r.size === size) || rows.at(-1)!,
    font = fontName(body.font);
  if (!font) ir.issues.push("字体无法匹配，回退系统字体");
  if (!head.length) ir.issues.push("未发现明确模块边界");
  let images = ir.elements
    .filter((e) => e.type === "image")
    .map((e) => e.url)
    .filter(Boolean);
  let style = {
    font: font || "Microsoft YaHei",
    ink: color(body.ink) || "#222222",
    accent: color(h.ink) || "#153858",
    size,
    heading: h.size || 14,
    name: rows[0].size || 22,
    align: rows[0].align === "center" ? "center" : "left",
    rule: h.rule || +ir.elements.some((e) => e.type === "line") * 0.75,
    line: body.line
      ? body.line *
        (/[一-龥]/.test(rows.map((r) => r.text).join("")) ? 1.68 : 1.08)
      : 1.25,
    after:
      body.after ?? Math.max(0, (median(leading) || size * 1.7) - size * 1.25),
    before:
      h.before ??
      Math.max(
        2,
        (median(spacings) || size * 2.5) -
          (median(leading) || size * 1.6) -
          (h.size - size),
      ),
  };
  let result = {
    template: { v: 1, columns, margin, gap, background, slots, style },
    document: {
      v: 1,
      sections: sections.map(({ track, start, end, ...s }) => s),
      images,
    },
    analysis: { sections, rows, candidates },
  };
  return mode === "B" ? result : refine(result, ir, mode, fontName);
}
