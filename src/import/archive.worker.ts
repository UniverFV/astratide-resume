import { imageSize } from "../imageSize";
import { limits as l, requireSafe as check } from "./limits";
const utf = new TextDecoder("utf-8", { fatal: true });
function crc(data: Uint8Array) {
  let c = -1;
  for (const x of data) {
    c ^= x;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}
async function unpack(a: Uint8Array) {
  const v = new DataView(a.buffer),
    u = (i: number) => v.getUint16(i, true),
    w = (i: number) => v.getUint32(i, true);
  let end = a.length - 22;
  while (end >= 0 && w(end) !== 0x06054b50) end--;
  check(
    end >= 0 &&
      end + 22 + u(end + 20) === a.length &&
      u(end + 8) === u(end + 10) &&
      w(end + 4) === 0,
    "压缩目录损坏",
  );
  const count = u(end + 10),
    offset = w(end + 16);
  check(
    count <= l.files && offset + w(end + 12) === end,
    "文件条目过多或目录异常",
  );
  let total = 0,
    images = 0,
    xml = 0,
    pos = offset;
  const names = new Set<string>(),
    parts = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    check(w(pos) === 0x02014b50 && !(u(pos + 8) & 1), "不支持加密或异常 ZIP");
    const n = u(pos + 28),
      name = utf.decode(a.slice(pos + 46, pos + 46 + n)),
      method = u(pos + 10),
      packed = w(pos + 20),
      size = w(pos + 24),
      start = w(pos + 42);
    check(
      !names.has(name.toLowerCase()) &&
        /^[^\\:%\x00-\x1f]+$/.test(name) &&
        !name.startsWith("/") &&
        !name.split("/").some((k) => k === "." || k === ".."),
      "压缩包路径不安全",
    );
    names.add(name.toLowerCase());
    check(
      !/vba|activex|embedding|customUI|\.bin$|\.svg|\.html?|\.exe|\.mht|\.js$/i.test(
        name,
      ),
      "不支持宏、嵌入对象或矢量附件",
    );
    check(
      w(start) === 0x04034b50 &&
        u(start + 8) === method &&
        utf.decode(a.slice(start + 30, start + 30 + u(start + 26))) === name,
      "压缩包记录不一致",
    );
    const from = start + 30 + u(start + 26) + u(start + 28);
    check(
      from + packed <= offset &&
        [0, 8].includes(method) &&
        size <= Math.max(1, packed) * l.ratio &&
        size + total <= l.total,
      "解压大小、压缩比或格式超限",
    );
    if (/\.(xml|rels)$/i.test(name))
      check(size <= l.xml && xml + size <= 12e6, "XML 过大");
    if (/^word\/media\//i.test(name))
      check(size < 3e6 && images < l.images, "图片体积或数量超限");
    check(
      !(u(start + 6) & 1) && (method !== 0 || packed === size),
      "压缩包记录不一致",
    );
    const input = a.slice(from, from + packed),
      out = new Uint8Array(size);
    let written = 0;
    const stream = new Blob([input]).stream();
    const reader = (
      method
        ? stream.pipeThrough(new DecompressionStream("deflate-raw"))
        : stream
    ).getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      check(
        (total += value.length) <= l.total && written + value.length <= size,
        "实际解压超限",
      );
      out.set(value, written);
      written += value.length;
    }
    check(written === size && crc(out) === w(pos + 16), "压缩数据校验失败");
    if (/\.(xml|rels)$/i.test(name)) {
      check(size <= l.xml && (xml += size) <= 12e6, "XML 过大");
      const s = utf.decode(out);
      check(
        !/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|macroEnabled|oleObject|altChunk|attachedTemplate/i.test(
          s,
        ),
        "文档包含不安全 XML 或嵌入对象",
      );
      let depth = 0,
        nodes = 0;
      for (const [tag] of s.matchAll(/<[^>]+>/g)) {
        if (/^<\//.test(tag)) depth--;
        else if (!/^<[!?]/.test(tag) && !tag.endsWith("/>")) depth++;
        check(depth <= 80 && ++nodes < 120000, "XML 结构过深或过于复杂");
      }
      parts.set(name, out);
    } else if (/^word\/media\/.+/i.test(name)) {
      check(
        ++images <= l.images && size < 3e6 && /\.(png|jpe?g)$/i.test(name),
        "仅接受限量 PNG/JPEG 图片",
      );
      imageSize(out, l.pixels);
      parts.set(name, out);
    }
    pos += 46 + n + u(pos + 30) + u(pos + 32);
  }
  check(
    parts.has("word/document.xml") && parts.has("[Content_Types].xml"),
    "缺少 Word 正文或内容类型",
  );
  return parts;
}
self.onmessage = async (e) => {
  try {
    self.postMessage(await unpack(e.data));
  } catch (err) {
    self.postMessage(err instanceof Error ? err.message : "压缩包损坏");
  }
};
