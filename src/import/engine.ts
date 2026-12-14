import { classifyImages } from "./images";
import { limits as l, requireSafe as check } from "./limits";
import type { build } from "./build";
import {
  irSchema,
  current,
  project,
  cn,
  en,
  bind,
  type DocumentIR,
} from "../core/model";
import { convert } from "../adapters/document-import";
import type { Evidence, Row } from "./structure";
import { entry, section } from "../core/catalog";
function unzip(bytes: Uint8Array, signal: AbortSignal) {
  return new Promise<Map<string, Uint8Array>>((resolve, reject) => {
    const worker = new Worker(new URL("./archive.worker.ts", import.meta.url), {
      type: "module",
    });
    function finish() {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    }
    function cancel() {
      finish();
      reject(Error("已取消或超时"));
    }
    signal.addEventListener("abort", cancel, { once: true });
    worker.onerror = () => {
      finish();
      reject(Error("解压中断，请重新选择文件"));
    };
    worker.onmessage = (e) => {
      finish();
      if (typeof e.data === "string") reject(Error(e.data));
      else resolve(e.data);
    };
    worker.postMessage(bytes, [bytes.buffer]);
  });
}
const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, Number.isFinite(n) ? n : a));
export type Source = DocumentIR &
  Evidence & { columns?: number[]; margin?: number[] };
function analyze(
  ir: Source,
  signal: AbortSignal,
): Promise<ReturnType<typeof build>> {
  return new Promise((resolve, reject) => {
    const task = new Worker(new URL("./layout.worker.ts", import.meta.url), {
      type: "module",
    });
    const cancel = () => {
      signal.removeEventListener("abort", cancel);
      task.terminate();
      reject(Error("布局分析被中断，请拆分文档重试"));
    };
    signal.addEventListener("abort", cancel, { once: true });
    task.onerror = cancel;
    task.onmessage = (e) => {
      signal.removeEventListener("abort", cancel);
      task.terminate();
      if (!e.data) return cancel();
      ir.issues = e.data.issues;
      resolve(e.data.model);
    };
    task.postMessage(ir);
  });
}
export async function parseFile(
  file: File,
  signal: AbortSignal,
  progress: (s: string) => void,
) {
  const start = performance.now(),
    images: string[] = [];
  check(file.size <= l.bytes && file.size >= 8, "文件为空、损坏或超过 10 MiB");
  const ext = file.name.split(".").pop()?.toLowerCase();
  check(ext === "docx" || ext === "pdf", "请使用 .docx 或文本型 .pdf");
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const magic = String.fromCharCode(...bytes.slice(0, 5));
  let input;
  if (ext === "pdf") {
    check(magic === "%PDF-", "PDF 文件头不匹配");
    const raw = new TextDecoder("latin1").decode(bytes);
    check(/%%EOF/.test(raw.slice(-2048)), "PDF 不完整");
    check(
      !/\/(?:JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA)\b/.test(raw),
      "已阻止脚本、启动动作或嵌入附件",
    );
    progress("加载识别组件 · PDF 阅读器");
    const { pdf } = await import("./pdf.js");
    signal.throwIfAborted();
    progress("解析原始文档 · PDF");
    input = await pdf(bytes, images, signal, (msg: string) =>
      progress("解析原始文档 · " + msg),
    );
  } else {
    check(magic.startsWith("PK\x03\x04"), "请选择未加密的 DOCX 文件");
    progress("解析原始文档 · 检查压缩目录及解压预算");
    const parts = await unzip(bytes, signal);
    progress("加载识别组件 · Word 阅读器");
    const { word } = await import("./word.js");
    signal.throwIfAborted();
    progress("解析原始文档 · 段落、样式和表格");
    input = await word(parts, signal);
  }
  signal.throwIfAborted();
  check(input.elements.length <= l.parts, "文档元素过多，请拆分后导入");
  check(
    (input.elements as unknown as Row[]).some((e: Row) => e.text?.trim()),
    "未发现文字层。扫描件需先 OCR，当前版本不支持。",
  );
  const ir = irSchema.parse({
    ...input,
    v: 1,
    elements: (input.elements as unknown as Row[]).map((e: Row, i: number) => ({
      ...e,
      page: e.page ?? 0,
      id: "e" + i,
      order: i,
      source: ext + "/" + i,
    })),
  }) as Source;
  const parsed = performance.now();
  progress("分析布局与内容 · 栏目、标题和日期");
  await new Promise((r) => setTimeout(r, 10));
  signal.throwIfAborted();
  const model = await analyze(ir, signal);
  progress("重建可编辑简历");
  await new Promise<void>((resolve) => setTimeout(resolve, 24));
  signal.throwIfAborted();
  const t = model.template,
    s = t.style;
  t.background = Array.from(t.background, (x) => x ?? null);
  t.margin = t.margin.map((v: number) => clamp(v, 0, 90));
  t.gap = clamp(t.gap, 0, 40);
  if (t.columns.length === 2) {
    const ratio = clamp(t.columns[0], 0.2, 0.8);
    t.columns = [ratio, 1 - ratio];
  }
  s.size = clamp(s.size, 8, 20);
  s.heading = clamp(s.heading, 9, 32);
  s.line = clamp(s.line, 1.15, 2.5);
  s.before = clamp(s.before, 0, 40);
  s.after = clamp(s.after, 0, 24);
  s.rule = s.rule || 0;
  for (const slot of t.slots) {
    slot.style.size = clamp(slot.style.size, 9, 32);
    slot.style.before = clamp(slot.style.before ?? s.before, 0, 40);
  }
  const result = convert(
      { model, ir: { ...ir, elements: ir.elements.map(({ url, ...x }) => x) } },
      true,
    ),
    p = result.project,
    r = current(p);
  p.doc.name = ext === "pdf" ? "PDF 导入稿" : "Word 导入稿";
  const rows: Row[] = model.analysis.rows;
  const head = model.document.sections[0];
  p.doc.profile.contact = head.items
    .slice(0, 1)
    .map((i: Row) => [i.text, i.date].filter(Boolean).join(" "))
    .join("");
  let unclassifiedId: string | undefined;
  const compactHeader =
    ir.format === "pdf" &&
    s.align === "center" &&
    head.items.length > 1 &&
    head.items.length <= 4 &&
    head.items.every((item: Row) => !item.date && item.text.length <= 75) &&
    /@|1[3-9]\d{9}/.test(p.doc.profile.contact);
  if (compactHeader) {
    p.doc.profile.contact = head.items.map((x: Row) => x.text).join("\n");
    p.doc.profile.lines = [
      { key: "name", align: "center" },
      { key: "role", hidden: true },
      { key: "contact", align: "center" },
    ];
  } else if (head.items.length > 1) {
    const extra = section(
      "custom",
      "待归类内容",
      ...head.items
        .slice(1)
        .map((i: Row) =>
          entry(
            "",
            "",
            "",
            html([i.text, i.date].filter(Boolean).join(" ")),
            true,
          ),
        ),
    );
    unclassifiedId = extra.id;
    p.doc.sections.unshift(extra);
    bind(p, extra.id, { track: "top" });
    p.diagnostics!.warnings.push("页首有多行，请核对「待归类内容」");
  }
  if (cn.includes(s.font)) r.style.cn = s.font;
  if (en.includes(s.font)) r.style.en = s.font;
  r.style.align = s.align;
  if (ir.format === "pdf") {
    const slots = t.slots.slice(1);
    if (
      s.align === "center" &&
      slots.some(
        (slot: { style: { align?: string } }) => slot.style.align === "left",
      )
    ) {
      r.style.header = "center";
      r.style.align = "left";
    }
    // Estimate inter-item spacing from repeated bullet baselines, excluding
    // continuations, page transitions and column changes.
    const gaps: number[] = [];
    rows.forEach((row, i) => {
      const prev = rows[i - 1];
      if (
        row.role === "bullet" &&
        prev?.role === "bullet" &&
        prev.track === row.track &&
        prev.page === row.page
      ) {
        const pitch = row.baseline - (prev.lastBaseline ?? prev.baseline);
        if (pitch >= s.size && pitch <= s.size * 2)
          gaps.push(pitch - s.size * s.line);
      }
    });
    if (gaps.length >= 2)
      r.style.entryGap = clamp(
        gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)],
        1,
        6,
      );
  }

  for (const [j, src] of model.document.sections.slice(1).entries()) {
    const a =
      p.doc.sections[j + Number(!compactHeader && head.items.length > 1)];
    const st = t.slots[j + 1].style;
    if (st.inset) bind(p, a.id, { pad: clamp(st.inset, 0, 16) });
    const datedList = src.items.filter((i: Row) => i.date).length > 1;
    for (const [k, item] of src.items.entries()) {
      const row = rows[Number(item.id.slice(1))];
      const body = a.items[k]?.fields.find((x) => x.role === "rich");
      if (
        body &&
        row?.runs &&
        item.role !== "entry" &&
        !item.date &&
        row.runs.map((v: Row) => v.text).join("") === item.text
      ) {
        body.value =
          "<p>" +
          row.runs
            .map((run: Row) => {
              let x = escapeText(run.text);
              if (run.bold) x = "<strong>" + x + "</strong>";
              if (run.italic) x = "<em>" + x + "</em>";
              if (run.underline) x = "<u>" + x + "</u>";
              return x;
            })
            .join("") +
          "</p>";
      }
      if (datedList && item.date && body?.value === "<p></p>") {
        a.items[k].fields = a.items[k].fields.filter((f) => f !== body);
      }
      if (body && item.role === "bullet" && !/^[•●▪◦]/.test(item.text))
        body.value = body.value
          .replace(/^<p>/, "<ul><li><p>")
          .replace(/<\/p>$/, "</p></li></ul>");
    }
  }
  classifyImages(p, ir);
  p.diagnostics!.fonts = Array.from(
    new Set(rows.map((q) => q.font || "未知")),
  ).map((f) => f + " → " + r.style.en + " / " + r.style.cn);
  p.diagnostics!.uncertain = rows.filter((q) => q.uncertain).map((q) => q.text);
  if (Object.keys(p.assets).length)
    p.diagnostics!.warnings.push("请核对头像及其他图片位置");
  const elapsed = performance.now();
  return {
    ir,
    images,
    model,
    unclassifiedId,
    p: project.parse(p),
    timing: { parse: parsed - start, rebuild: elapsed - parsed },
    format: ext,
  };
}
const escapeText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const html = (s: string) => "<p>" + escapeText(s) + "</p>";
export type Parsed = Awaited<ReturnType<typeof parseFile>>;
