import { portrait } from "../storage";
const all = (p, n) => Array.from(p?.getElementsByTagNameNS("*", n) || []),
  one = (p, n) => all(p, n)[0],
  attr = (p, n = "val") => p?.getAttribute("w:" + n) || undefined,
  val = (p, n) => attr(one(p, n));
const rgb = (s) => (/^[a-f0-9]{6}$/i.test(s) ? "#" + s : "#222222");
export async function word(data, signal) {
  const docs = new Map(),
    issues = [],
    elements = [];
  let start = performance.now();
  async function tick() {
    if (performance.now() - start > 15) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      start = performance.now();
    }
    signal.throwIfAborted();
  }
  for (const [path, bytes] of data) {
    await tick();
    if (!/\.(xml|rels)$/i.test(path)) continue;
    const body = new TextDecoder().decode(bytes);
    const node = new DOMParser().parseFromString(body, "application/xml");
    if (one(node, "parsererror") || node.querySelector("parsererror"))
      throw Error("Word XML 损坏");
    for (const e of all(node, "Relationship")) {
      const target = e.getAttribute("Target") || "";
      if (
        e.getAttribute("TargetMode")?.toLowerCase() === "external" ||
        /^[a-z]+:|^\/\/|\\|%2e/i.test(target)
      ) {
        if (e.getAttribute("Type")?.endsWith("/hyperlink")) {
          issues.push("外部链接仅保留文字");
          continue;
        }
        throw Error("已阻止外部资源引用");
      }
    }
    if (
      /^word\/(header|footer|footnotes|endnotes)\d*\.xml$/i.test(path) &&
      one(node, "p")
    )
      issues.push("页眉页脚或注释按独立文本附后");
    docs.set(path, node);
  }
  if (!one(docs.get("word/document.xml"), "body"))
    throw Error("缺少 Word 正文");
  const xml = (n) => docs.get("word/" + n + ".xml");
  let d = await xml("document"),
    styles = await xml("styles"),
    theme = await xml("theme/theme1"),
    sec = one(d, "sectPr"),
    pg = one(sec, "pgSz"),
    m = one(sec, "pgMar");
  let margin = ["top", "right", "bottom", "left"].map(
    (k) => +attr(m, k) / 20 || 36,
  );
  let cols = all(one(d, "tblGrid"), "gridCol").map((c) => +attr(c, "w") / 20),
    columns =
      cols.length === 2 ? cols.map((a) => a / (cols[0] + cols[1])) : [1],
    background = [];
  if (
    columns.length === 1 &&
    +attr(one(sec, "cols"), "num") === 2 &&
    all(d, "br").some((b) => attr(b, "type") === "column")
  )
    columns = [0.5, 0.5];
  let nativeTrack = 0;
  if (one(d, "txbxContent")) issues.push("浮框按 XML 顺序展开，需核对");
  if (+attr(one(sec, "cols"), "num") > 1) issues.push("连续分栏需手工确认");
  if (cols.length > 2 || one(d, "vMerge")) issues.push("复杂表格已线性化");
  const styleMap = new Map(
    all(styles, "style").map((s) => [attr(s, "styleId"), s]),
  );
  function style(p) {
    let a = {},
      seen = new Set();
    function read(n) {
      if (!n || seen.has(n)) return;
      seen.add(n);
      let parent = val(n, "basedOn");
      if (seen.size > 40) throw Error("样式继承过深");
      if (parent) read(styleMap.get(parent));
      let fonts = one(n, "rFonts"),
        font = attr(fonts, "eastAsia") || attr(fonts, "ascii");
      if (
        (!font || (!attr(fonts, "eastAsia") && attr(fonts, "eastAsiaTheme"))) &&
        (attr(fonts, "asciiTheme") || attr(fonts, "eastAsiaTheme"))
      ) {
        font = one(
          one(
            theme,
            attr(fonts, "asciiTheme")?.startsWith("major")
              ? "majorFont"
              : "minorFont",
          ),
          "latin",
        )?.getAttribute("typeface");
        let key = attr(fonts, "eastAsiaTheme");
        let family = one(
          theme,
          key?.startsWith("major") ? "majorFont" : "minorFont",
        );
        if (/[一-龥]/.test(p.textContent))
          font =
            all(family, "font")
              .find((f) => f.getAttribute("script") === "Hans")
              ?.getAttribute("typeface") ||
            one(family, "ea")?.getAttribute("typeface") ||
            font;
      }
      let sp = one(n, "spacing");
      for (let [k, v] of Object.entries({
        font,
        size: +val(n, "sz") / 2,
        ink: val(n, "color") && rgb(val(n, "color")),
        bold: one(n, "b") ? !["0", "false"].includes(val(n, "b")) : undefined,
        align: val(n, "jc"),
        before: +attr(sp, "before") / 20,
        after: +attr(sp, "after") / 20,
        line: +attr(sp, "line") / 240,
        level: val(n, "outlineLvl"),
        rule: one(n, "bottom") ? +attr(one(n, "bottom"), "sz") / 8 : undefined,
      }))
        if (v !== undefined && !Number.isNaN(v)) a[k] = v;
    }
    read(one(styles, "docDefaults"));
    for (let id of [val(p, "pStyle"), val(p, "rStyle")])
      if (id) read(styleMap.get(id));
    read(one(p, "pPr"));
    read(one(p, "rPr"));
    return a;
  }
  if (!one(d, "pgSz")) issues.push("未声明纸张尺寸，按 A4 估算");
  if (
    all(d, "sectPr").length > 1 ||
    all(d, "br").some((x) => attr(x, "type") === "page")
  )
    issues.push("已连续读取各节，原分页需手工检查");
  const paragraphs = [
    ...all(d, "p"),
    ...[...docs].flatMap(([k, v]) =>
      /^word\/(header|footer|footnotes|endnotes)\d*\.xml$/i.test(k)
        ? all(v, "p")
        : [],
    ),
  ];
  if (
    paragraphs.length > 1800 ||
    all(d, "r").length > 7000 ||
    all(styles, "style").length > 1200
  )
    throw Error("段落或样式数量超限");
  for (let p of paragraphs) {
    await tick();
    let text = Array.from(p.querySelectorAll("*"))
      .filter(
        (n) =>
          ["t", "tab", "br"].includes(n.localName) &&
          n.closest("p") === p &&
          !n.closest("pPr"),
      )
      .map((n) =>
        n.localName === "t"
          ? n.textContent
          : n.localName === "tab"
            ? "\t"
            : "\n",
      )
      .join("");
    let cell = p.closest("tc"),
      track =
        cell && columns.length === 2 && val(cell, "gridSpan") !== "2"
          ? all(cell.parentNode, "tc").indexOf(cell)
          : -1;
    if (!cols.length && columns.length === 2) {
      if (all(p, "br").some((b) => attr(b, "type") === "column"))
        nativeTrack = 1;
      track = nativeTrack;
    }
    if (track >= columns.length) {
      track = -1;
      issues.push("多余单元格按通栏展示");
    }
    let bg = attr(one(cell, "shd"), "fill");
    if (bg && track >= 0) background[track] = rgb(bg);
    if (text.trim())
      elements.push({
        type: "paragraph",
        text,
        track,
        ...style(p),
        italic: !!one(p, "i"),
        underline: !!one(p, "u"),
        bullet: !!one(p, "numPr"),
        fontSource: val(p, "pStyle") || "direct",
        inset:
          +attr(one(one(cell, "tcMar") || one(d, "tblCellMar"), "left"), "w") /
            20 || 0,
        tabs: all(p, "tab").length,
        runs: all(p, "r")
          .filter((r) => r.closest("p") === p)
          .map((r) => ({
            text: all(r, "t")
              .map((t) => t.textContent)
              .join(""),
            ...style(r),
            italic: !!one(r, "i"),
            underline: !!one(r, "u"),
          })),
      });
  }
  for (const [name, bytes] of data)
    if (name.startsWith("word/media/")) {
      const rid = all(docs.get("word/_rels/document.xml.rels"), "Relationship")
        .find((n) => n.getAttribute("Target")?.endsWith(name.split("/").pop()))
        ?.getAttribute("Id");
      const pics = all(d, "blip").filter(
        (n) => rid && n.getAttribute("r:embed") === rid,
      );
      const pic = pics[0]?.closest("inline,anchor"),
        extent = one(pic, "extent");
      elements.push({
        type: "image",
        align: val(pic?.closest("p"), "jc") ?? one(pic, "align")?.textContent,
        early:
          paragraphs.indexOf(pic?.closest("p")) >= 0 &&
          paragraphs.indexOf(pic.closest("p")) < 5,
        repeats: pics.length,
        alt: one(pic, "docPr")?.getAttribute("descr") || "",
        width: +extent?.getAttribute("cx") / 12700 || 42,
        height: +extent?.getAttribute("cy") / 12700 || 52,
        url: await portrait(
          new Blob([bytes], {
            type: bytes[0] === 137 ? "image/png" : "image/jpeg",
          }),
        ),
      });
    }
  if (!elements.length) throw Error("未找到可读文档");
  return {
    format: "docx",
    pages: [
      {
        size: ["w", "h"].map(
          (k) => +attr(pg, k) / 20 || (k === "w" ? 595 : 842),
        ),
        estimated: true,
      },
    ],
    margin,
    columns,
    background,
    table: {
      cols,
      span: all(d, "gridSpan").map((n) => attr(n)),
      vertical: all(d, "vMerge").length,
    },
    elements,
    issues: [...new Set(issues)],
  };
}
