import {
  getDocument,
  OPS,
  Util,
  GlobalWorkerOptions,
} from "pdfjs-dist/build/pdf.mjs";
import worker from "pdfjs-dist/build/pdf.worker.mjs?url";
import { limits } from "./limits";
GlobalWorkerOptions.workerSrc = worker;
export async function checkWorker() {
  const w = new Worker(worker, { type: "module" });
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(reject, 12000);
      w.onmessage = () => {
        clearTimeout(t);
        resolve(true);
      };
      w.onerror = () => {
        clearTimeout(t);
        reject();
      };
    });
  } finally {
    w.terminate();
  }
}
function point(a, m) {
  Util.applyTransform(a, m);
  return a;
}
const names = Object.fromEntries(Object.entries(OPS).map(([k, v]) => [v, k]));
const norm = (s) => s.replace(/\s/g, "");
export async function pdf(data, preview, signal, progress) {
  const assetRoot = new URL("pdf-assets/", document.baseURI);
  let task = getDocument({
    data,
    isEvalSupported: false,
    cMapUrl: new URL("cmaps/", assetRoot).href,
    cMapPacked: true,
    standardFontDataUrl: new URL("standard_fonts/", assetRoot).href,
    maxImageSize: limits.pixels,
    canvasMaxAreaInBytes: 64000000,
    enableXfa: false,
    useWasm: false,
    stopAtErrors: true,
  });
  const stop = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener("abort", stop, { once: true });
  const doc = await task.promise.catch((e) => {
    signal.removeEventListener("abort", stop);
    stop();
    throw Error(
      e.name === "PasswordException"
        ? "加密 PDF 请先解除密码"
        : "PDF 格式损坏或无法解码",
    );
  });
  let raster = 0,
    extracted = 0;
  let elements = [],
    pages = [],
    issues = [];
  try {
    if (doc.numPages > limits.pages) throw Error("超过 10 页");
    if (await doc.getJSActions()) throw Error("不支持带脚本的 PDF");
    for (let page = 0; page < doc.numPages; page++) {
      signal.throwIfAborted();
      progress("正在读取第 " + (page + 1) + " / " + doc.numPages + " 页");
      let p = await doc.getPage(page + 1),
        v = p.getViewport({ scale: 1 });
      if (v.width > 4500 || v.height > 4500 || v.width * v.height > 4000000)
        throw Error("页面超限");
      const t = await p.getTextContent(),
        op = await p.getOperatorList();
      if (op.fnArray.length > limits.ops || t.items.length > limits.parts)
        throw Error("页面过于复杂");
      pages.push({ estimated: false, size: [v.width, v.height] });

      let c = document.createElement("canvas"),
        vp = p.getViewport({ scale: 2 });
      c.width = Math.ceil(vp.width);
      c.height = Math.ceil(vp.height);
      await p.render({
        canvasContext: c.getContext("2d"),
        viewport: vp,
        annotationMode: 0,
      }).promise;
      const png = c.toDataURL();
      if ((raster += png.length) > 32000000)
        throw Error("页面图像资源超限，请拆分文档");
      preview.push(png);

      let state = { ink: "#000000", matrix: v.transform },
        stack = [],
        glyphs = [],
        cursor = 0;
      for (let [i, fn] of op.fnArray.entries()) {
        if (elements.length >= limits.parts) throw Error("文档元素超限");
        let a = op.argsArray[i],
          name = names[fn];
        if (name === "save") stack.push({ ...state });
        if (name === "restore") state = stack.pop() || state;
        if (name === "transform")
          state.matrix = Util.transform(state.matrix, a);
        if (name === "setFillRGBColor")
          state.ink =
            typeof a === "string"
              ? a
              : typeof a[0] === "string"
                ? a[0]
                : "#" +
                  Array.from(a)
                    .map((n) => n.toString(16).padStart(2, "0"))
                    .join("");
        if (name === "showText")
          for (let g of a[0])
            if (g?.unicode)
              for (let ch of norm(g.unicode))
                if (glyphs.length > 200000) throw Error("页面字形数量超限");
                else glyphs.push({ ch, ink: state.ink, i });
        let image = /^paint(Inline)?ImageXObject$/.test(name);
        if (image || (name === "constructPath" && a[0] !== OPS.endPath)) {
          let b = image ? [0, 0, 1, 1] : a[2];
          if (!b || b.length !== 4) continue;
          let [x, y] = point([b[0], b[1]], state.matrix),
            [u, h] = point([b[2], b[3]], state.matrix);
          let box = [
            Math.min(x, u),
            Math.min(y, h),
            Math.abs(x - u),
            Math.abs(y - h),
          ];
          let el = {
            type: image
              ? "image"
              : Math.min(...box.slice(2)) < 3
                ? "line"
                : "rect",
            page,
            box,
            ink: state.ink,
            op: i,
          };
          if (image && box[2] * box[3] > 0) {
            if (
              box[2] * box[3] > 600000 ||
              Math.max(...box.slice(2)) > 2000 ||
              extracted >= limits.images
            ) {
              issues.push("大图仅保留在原件中");
              elements.push(el);
              continue;
            }
            let part = document.createElement("canvas");
            part.width = box[2] * 2;
            part.height = box[3] * 2;
            part.getContext("2d").drawImage(c, -box[0] * 2, -box[1] * 2);
            if (part.width && part.height) {
              el.url = part.toDataURL();
              extracted++;
              if (el.url.length > 3000000) {
                delete el.url;
                issues.push("图片过大，请手动补充");
              }
            }
            part.width = 0;
          }
          elements.push(el);
        }
      }
      for (let a of t.items) {
        if (!a.str?.trim()) continue;
        let tr = Util.transform(v.transform, a.transform),
          size = Math.hypot(tr[2], tr[3]),
          font = p.commonObjs.has(a.fontName)
            ? p.commonObjs.get(a.fontName).name
            : t.styles[a.fontName]?.fontFamily;
        let s = norm(a.str),
          offset = glyphs
            .slice(cursor, cursor + s.length + 32)
            .map((g) => g.ch)
            .join("")
            .indexOf(s),
          g = offset < 0 ? null : glyphs[cursor + offset];
        if (g) cursor += offset + s.length;
        else issues.push("颜色未对齐");
        elements.push({
          type: "text",
          text: a.str,
          page,
          font,
          bold: /bold/i.test(font),
          size,
          ink: g?.ink,
          op: g?.i,
          box: [
            tr[4],
            tr[5] - size * (t.styles[a.fontName]?.ascent || 0.86),
            a.width,
            size,
          ],
          baseline: tr[5],
          fontSource: a.fontName,
          transform: tr,
        });
      }
      c.width = 0;
      p.cleanup();
      if (!t.items.some((a) => a.str?.trim()))
        issues.push("第 " + (page + 1) + " 页无文字层，需 OCR");
      if (t.items.some((a) => /[\uFFFD\u0000]/.test(a.str)))
        issues.push("疑似编码损坏");
    }
    if (pages.length > 1 && issues.some((x) => x.includes("OCR")))
      issues.push("无文字层页面仅作对照，保存前请手动补录");
    if (pages.length > 1) issues.push("多页需校对分页");
    return { format: "pdf", elements, pages, issues: [...new Set(issues)] };
  } finally {
    signal.removeEventListener("abort", stop);
    await task.destroy();
  }
}
