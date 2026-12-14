export type Row = Record<string, any> & { text: string; id: string };
export type Evidence = {
  elements: Row[];
  format: string;
  issues: string[];
  pages: { size: number[] }[];
};
const median = (a: number[]) =>
  a.filter(Number.isFinite).sort((x, y) => x - y)[
    Math.floor(a.filter(Number.isFinite).length / 2)
  ];
const month = String.raw`(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?`;
const stamp = String.raw`(?:\d{4}(?:[./-]\d{1,2}(?:[./-]\d{1,2})?|年(?:\d{1,2}月(?:\d{1,2}日?)?)?)?|(?:\d{1,2}\s+)?${month}\s+(?:\d{1,2},?\s+)?\d{4})`;
export const date = new RegExp(
  String.raw`^${stamp}(?:\s*(?:至今|(?:至|到|[—–~～-]|to)\s*(?:今|至今|present|current|now|${stamp})))?$`,
  "i",
);
const label =
  /^(?:[\s◆●■·]+)?(?:教育|学历|技能|科研|研究|实习|工作|项目|荣誉|获奖|实践|个人|自我|证书|论文|经历|社会|语言|校内|职业|专业|活动|获奖|education|skills?|work|experienc|project|research|award|summary|profile|publication|language|employment|certification|interest|training|volunteer|about)/i;
const clean = (s: string) => (/^#[a-f\d]{6}$/i.test(s) ? s : undefined);
const end = (r: Record<string, any>) => r.box[0] + r.box[2];
function combine(a: Row, b: Row, sep = " ") {
  a.text += sep + b.text;
  a.refs.push(...b.refs);
  a.box = [
    a.box[0],
    a.box[1],
    Math.max(end(a), end(b)) - a.box[0],
    Math.max(a.box[3], b.box[1] + b.box[3] - a.box[1]),
  ];
}
export function partition(
  ir: Evidence,
  rows: Row[],
  size: number,
  width: number,
) {
  let lines = ir.elements.filter(
      (e) => e.type === "line" && e.box[2] > size * 3,
    ),
    rects = ir.elements.filter(
      (e) =>
        e.type === "rect" &&
        e.box[3] > size * 4 &&
        e.box[2] > width * 0.1 &&
        e.box[2] < width * 0.75,
    );
  for (let r of rows) {
    r.refs = [r.id];
    r.dateOnly = date.test(r.text.trim());
  }
  rows.sort(
    (a, b) => a.page - b.page || a.baseline - b.baseline || a.box[0] - b.box[0],
  );
  // A fallback Latin font can put a right-hand date slightly above the
  // corresponding CJK name. Sort inside a bounded baseline band first.
  for (let start = 0; start < rows.length;) {
    let stop = start + 1;
    const anchor = rows[start];
    while (
      stop < rows.length &&
      rows[stop].page === anchor.page &&
      rows[stop].baseline - anchor.baseline < 0.3 * size
    )
      stop++;
    if (stop - start > 1) {
      const band = rows.slice(start, stop).sort((a, b) => a.box[0] - b.box[0]);
      rows.splice(start, band.length, ...band);
    }
    start = stop;
  }
  // Join the longest valid date before looking for shared column starts.
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!/^(?:\d|[a-z]{3})/i.test(r.text.trim()) || r.text.length > 40)
      continue;
    let best = i,
      value = r.text.trim();
    for (let j = i + 1; j < Math.min(i + 12, rows.length); j++) {
      const q = rows[j],
        gap = q.box[0] - end(rows[j - 1]);
      if (
        q.page !== r.page ||
        Math.abs(q.baseline - r.baseline) > size * 0.32 ||
        gap > size ||
        gap < -size * 0.3 ||
        Math.abs(q.size - r.size) > size * 0.3
      )
        break;
      value += (gap > size * 0.12 ? " " : "") + q.text.trim();
      if (date.test(value) || date.test(value.replace(/\s/g, ""))) best = j;
    }
    if (best > i) {
      for (const q of rows.splice(i + 1, best - i))
        combine(r, q, q.box[0] - end(r) > size * 0.12 ? " " : "");
      r.dateOnly = true;
    }
  }
  let left = Math.min(...rows.map((r) => r.box[0])),
    top = Math.min(
      rows[0].box[1],
      ...ir.elements.filter((e) => e.type === "image").map((e) => e.box[1]),
    );
  let margin = [top, left, left, left].map((v) => Math.min(90, Math.max(8, v)));
  let xs = rows
    .map((r) => Math.round(r.box[0]))
    .filter((x) => x - left > width * 0.17 && x < width * 0.94);
  let candidates = [...new Set<number>(xs)]
    .map((x) => {
      let right = rows.filter((r) => Math.abs(r.box[0] - x) < size * 0.65);
      let dates = right.filter((r) => r.dateOnly),
        paired = dates.filter((d) =>
          rows.some(
            (r) =>
              r.page === d.page &&
              end(r) < x &&
              Math.abs(r.baseline - d.baseline) < size * 0.35,
          ),
        );
      let independent = right.filter(
        (r) =>
          !r.dateOnly && (r.bold || r.size > size * 1.12 || label.test(r.text)),
      ).length;
      let side = rows.filter((r) => r.box[0] < x - size && end(r) < x);
      let crossings = rows.filter(
        (r) => r.box[0] < x - size && end(r) > x + 1,
      ).length;
      let spread =
        Math.max(...right.map((r) => r.baseline)) -
        Math.min(...right.map((r) => r.baseline));
      let band = rects.some(
        (e) =>
          Math.min(Math.abs(end(e) - x), Math.abs(e.box[0] - x)) < size * 2,
      );
      const prose = right.filter(
        (r) => !r.dateOnly && r.text.trim().length > 3,
      );
      const aligned = right.filter((r) =>
        side.some(
          (l) =>
            l.page === r.page &&
            Math.abs(l.baseline - r.baseline) < size * 0.35,
        ),
      ).length;
      const narrow = median(right.map((r) => r.box[2])) < width * 0.18;
      let score =
        right.length +
        Math.min(3, independent) +
        Number(band) * 3 -
        crossings * 2 -
        3 * paired.length -
        (narrow && !independent && !band && aligned >= right.length * 0.75
          ? 3
          : 0);
      return {
        x,
        count: right.length,
        dates: dates.length,
        paired: paired.length,
        independent,
        crossings,
        spread,
        band,
        score,
        accept:
          dates.length < right.length * 0.6 &&
          (independent > 0 || band || prose.length >= 3) &&
          side.length >= 3 &&
          ((right.length >= 3 && spread > 3 * size) ||
            (right.length === 2 &&
              band &&
              independent > 0 &&
              !dates.length &&
              crossings === 0 &&
              spread > size * 1.25)) &&
          paired.length < 0.5 * right.length &&
          score >= 5,
      };
    })
    .sort((a, b) => b.score - a.score);
  let best = candidates.find((c) => c.accept),
    split = (best?.x ?? 0) - size * 0.5,
    columns = [1],
    background: any[] = [];
  if (best && best.score <= 6)
    ir.issues.push("分栏依据较弱，请在样式设置中核对单双栏与栏宽");
  if (best) {
    let f = (split - left) / (width - 2 * left);
    columns = [f, 1 - f];
    for (let e of rects)
      background[e.box[0] + e.box[2] / 2 < split ? 0 : 1] = clean(e.ink);
  }
  let first = rows.find(
    (r, i) =>
      i > 0 &&
      r.baseline > rows[0].baseline + size * 0.35 &&
      (r.size > size * 1.12 ||
        r.bold ||
        (label.test(r.text) && r.text.length < 26) ||
        (best && r.box[0] >= split) ||
        lines.some(
          (e) =>
            Math.abs(e.box[1] - r.baseline) < size && e.box[1] >= r.baseline,
        )),
  );
  let merged: any[] = [];
  for (let [i, r] of rows.entries()) {
    r.track =
      i === 0 ||
      (r.page === 0 && r.baseline < (first?.baseline ?? 0) - size * 0.35)
        ? -1
        : best && r.box[0] >= split
          ? 1
          : 0;
    if (
      best &&
      r.box[0] < split - size &&
      end(r) > split + size &&
      r.page === 0 &&
      r.baseline <= first?.baseline
    )
      r.track = -1;
    let a = merged.findLast(
      (a) =>
        a.page === r.page &&
        a.track === r.track &&
        Math.abs(r.baseline - a.baseline) < size * 0.3 &&
        r.box[0] >= a.box[0],
    );
    if (a && (r.dateOnly || r.box[0] - end(a) < size * 4 || a.track < 0)) {
      if (!r.dateOnly) {
        const sep = r.box[0] - end(a) > size * 0.2 ? " " : "";
        a.runs ??= [{ text: a.text, bold: a.bold }];
        a.runs.push({ text: sep + r.text, bold: r.bold });
      }
      if (
        r.dateOnly &&
        !a.dateOnly &&
        (r.box[0] - end(a) > size * 2 || (a.bold && r.box[0] > width * 0.55))
      ) {
        a.date = r.text;
        a.relation = { from: a.id, to: r.id, type: "date" };
      }
      combine(a, r, r.box[0] - end(a) > 0.2 * size ? " " : "");
    } else merged.push(r);
  }
  rows = merged.sort(
    (a, b) => a.page - b.page || a.track - b.track || a.baseline - b.baseline,
  );
  for (let r of rows) {
    r.ruleEvidence = lines.some(
      (e) =>
        e.page === r.page &&
        Math.abs(e.box[0] - r.box[0]) < size * 2 &&
        e.box[1] - r.baseline >= -1 &&
        e.box[1] - r.baseline <= r.size * 0.85,
    );
    if (Math.abs(r.box[0] + r.box[2] / 2 - width / 2) < size)
      r.align = "center";
  }
  const name = rows[0];
  if (
    name.size > size * 1.3 &&
    Math.abs(name.box[0] + name.box[2] / 2 - width / 2) < width * 0.055
  )
    name.align = "center";
  return {
    rows,
    columns,
    background,
    margin,
    gap: best ? size : 0,
    candidates,
  };
}
export function classify(rows: Row[], size: number, ir: Evidence) {
  let body = rows.filter((r) => r.size <= size * 1.06 && !r.bold),
    ink = body
      .map((r) => r.ink)
      .sort(
        (a, b) =>
          body.filter((r) => r.ink === b).length -
          body.filter((r) => r.ink === a).length,
      )[0];
  let signatures = new Map();
  for (let r of rows) {
    if (ir.format === "docx" && r.text.includes("\t")) {
      const last = r.text.split("\t").at(-1)!.trim();
      if (date.test(last)) {
        r.text = r.text.trimEnd();
        r.date = last;
      }
    }
    r.refs ??= [r.id];
    r.signature = [r.size?.toFixed(1), r.ink, !!r.bold].join("/");
    signatures.set(r.signature, 1 + (signatures.get(r.signature) || 0));
  }
  const mainLeft = Math.min(
    ...rows.filter((x) => x.track === 0 && x.box).map((x) => x.box[0]),
  );
  for (let [i, r] of rows.entries()) {
    let prev = rows[i - 1],
      dy = r.baseline - prev?.baseline,
      space = dy > size * 2.4 || r.before >= size * 0.65;
    let large = r.size > size * 1.1,
      distinct = r.ink && r.ink !== ink,
      repeated = signatures.get(r.signature) > 1;
    let short = r.text.length < 55,
      prior = label.test(r.text) && r.text.length < 30;
    const mixed =
      r.runs?.some((x: Row) => x.bold) && r.runs.some((x: Row) => !x.bold);
    const indent =
      ir.format === "pdf" && r.box && r.track === 0 && r.box[0] - mainLeft;
    const list = !!(
      r.bullet ||
      /^[•●▪◦]/.test(r.text) ||
      (indent &&
        indent > size * 0.8 &&
        indent < size * 3 &&
        r.size < size * 1.22 &&
        !r.date &&
        rows.some(
          (x) =>
            x !== r &&
            x.page === r.page &&
            Math.abs(x.box[0] - r.box[0]) < 1 &&
            Math.abs(x.baseline - r.baseline) < size * 2.1,
        ))
    );
    let signals = {
      outline: r.level != null ? 6 : 0,
      rule: r.rule || r.ruleEvidence ? 3 : 0,
      large: large ? 2 : 0,
      weight: r.bold ? 1 : 0,
      accent: distinct ? 1.5 : 0,
      gap: space ? 1 : 0,
      prior: prior ? (repeated && (space || r.bold || distinct) ? 2 : 1) : 0,
      repeat: repeated && (large || distinct || r.bold) ? 1 : 0,
      penalty: r.date || r.dateOnly || !short ? -6 : 0,
    };
    let score = Object.values(signals).reduce((a, b) => a + b, 0);
    r.heading =
      i > 0 &&
      !list &&
      !r.date &&
      !(
        /[。；]$/.test(r.text) ||
        (!r.bold && r.text.length > 32 && !signals.rule && !signals.outline)
      ) &&
      !(mixed && !large && !signals.rule && !signals.outline) &&
      score >= 3.5 &&
      !(
        prev?.heading &&
        r.size <= size * 1.06 &&
        !signals.rule &&
        !space &&
        !signals.outline
      );
    r.evidence = { signals, score };
    r.uncertain = i > 0 && score >= 2 && score <= 4;
    r.role = r.heading
      ? "heading"
      : list
        ? "bullet"
        : r.date || (r.bold && !mixed && short && !/[。；]$/.test(r.text))
          ? "entry"
          : /^[•●▪\-]/.test(r.text)
            ? "bullet"
            : "body";
  }
  let result: any[] = [];
  for (let r of rows) {
    let a = result.at(-1);
    if (
      a &&
      ir.format === "pdf" &&
      a.box &&
      a.track === r.track &&
      r.page === a.page &&
      a.role === "body" &&
      r.role === "body" &&
      r.baseline - (a.lastBaseline || a.baseline) < size * 1.78 &&
      r.baseline > a.baseline &&
      a.box[2] > size * 14 &&
      !a.runs &&
      !r.runs &&
      !/[。.!?；;]$/.test(a.text) &&
      !a.date
    ) {
      combine(a, r, /[a-z\d]$/i.test(a.text) ? " " : "");
      a.lastBaseline = r.baseline;
    } else result.push(r);
  }
  return result;
}
export function refine(
  model: any,
  ir: Evidence,
  mode: string,
  fontName: (s: string) => string | undefined,
) {
  let { template: t, analysis: a, document: d } = model;
  let rows: Row[] = a.rows,
    styles = t.style;
  if (ir.format === "docx" && t.columns.length === 1)
    for (let s of a.sections)
      for (let v of rows.slice(s.start, s.end + 1)) v.track = s.track;
  a.unassigned = ir.elements
    .filter((e) => !rows.some((r) => r.refs?.includes(e.id)))
    .map((e) => e.id);
  a.pages = ir.pages.map((p, i) => ({
    ...p,
    regions: [-1, ...t.columns.keys()].map((track) => ({
      track,
      refs: rows
        .filter((r) => (r.page || 0) === i && r.track === track)
        .flatMap((r) => r.refs),
    })),
  }));
  a.order = rows.flatMap((r) => r.refs);
  a.relations = rows.flatMap((r) => (r.relation ? [r.relation] : []));
  a.uncertain = rows.filter((r) => r.uncertain).map((r) => r.id);
  a.corrections = [];
  if (a.uncertain.length) ir.issues.push("存在标题或条目歧义，请展开校对");
  t.v = d.v = 2;
  for (let [i, s] of d.sections.entries()) {
    let section = a.sections[i],
      r = rows[section.start],
      slot = t.slots[i];
    let sub = rows.slice(section.start + 1, section.end + 1);
    if (ir.format === "docx" && t.columns.length === 1)
      for (let v of [r, ...sub]) v.track = i ? 0 : -1;
    let entry;
    for (let [j, item] of s.items.entries()) {
      let q = sub[j];
      if (!q) continue;
      item.role = q.role;
      if (q.role === "entry") entry = item.id;
      if (entry) item.entryId = entry;
      if (q.date && item.text.endsWith(q.date)) {
        item.date = q.date;
        item.text = item.text.slice(0, -q.date.length).trimEnd();
        slot.dateAlign = "end";
      }
    }
    if (mode < "D") continue;
    let st: any = (slot.style = {
      size: r.size || styles.heading,
      ink: clean(r.ink) || styles.accent,
      bold: !!r.bold,
      font: fontName(r.font) || styles.font,
      rule: r.rule || (r.ruleEvidence ? 0.75 : 0),
      align: r.align === "center" ? "center" : "left",
    });
    if (r.font && !fontName(r.font) && !ir.issues.includes("部分字体已替换"))
      ir.issues.push("部分字体已替换");
    if (ir.format === "pdf") {
      let lead = median(
        sub
          .slice(1)
          .map((q, j) => q.baseline - (sub[j].lastBaseline || sub[j].baseline)),
      );
      let first = sub[0]?.baseline - r.baseline,
        prev = rows[section.start - 1];
      if (i > 0 && prev && prev.track === r.track)
        st.before = Math.max(
          0,
          Math.min(
            32,
            r.baseline -
              (prev.lastBaseline || prev.baseline) -
              styles.size * 0.25 -
              st.size,
          ),
        );
      if (first > 0)
        st.after = Math.max(
          0,
          Math.min(28, first - st.size * 0.25 - styles.size - st.rule),
        );
      if (lead > 0)
        st.bodyAfter = Math.min(22, Math.max(0, lead - styles.size * 1.25));
    } else {
      st.before = r.before;
      st.after =
        i || t.columns.length > 1 || d.images.length
          ? r.after
          : Math.min(r.after ?? styles.after, styles.after);
      if (r.inset != null) st.inset = Math.min(24, r.inset);
    }
  }
  if (mode >= "D") {
    let im = ir.elements.find((e) => e.type === "image");
    if (im)
      t.avatar = {
        width: Math.min(120, im.box?.[2] || im.width || 42),
        side: im.box?.[0] > ir.pages[0].size[0] / 2 ? "right" : "left",
      };
    if (ir.format === "pdf") {
      styles.after = 0;
      if (
        t.columns.length === 2 &&
        ir.elements.some((e) => e.type === "rect" && e.box[3] > 100)
      )
        t.gap = 3;
    }
  }
  return model;
}
