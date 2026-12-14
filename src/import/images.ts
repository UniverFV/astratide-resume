import { current, type Graphic, type Project, type Role } from "../core/model";
import type { Source } from "./engine";
export function classifyImages(p: Project, ir: Source) {
  const pics = ir.elements.filter((x) => x.url);
  delete p.doc.profile.photo;
  p.doc.graphics = pics.map((x, i): Graphic => {
    const key = "img" + i;
    const [w, h] = ir.pages[x.page].size;
    const [left, top, width, height] = x.box ?? [
      0,
      0,
      Number(x.width),
      Number(x.height),
    ];
    const ratio = width / height;
    const repeated =
      Number(x.repeats) > 1 || pics.some((y) => y !== x && x.url === y.url);
    const upper = x.box ? x.page === 0 && top < h * 0.28 : !!x.early;
    const near = ir.elements.some(
      (e) =>
        e.text &&
        e.page === x.page &&
        (!e.box || Math.abs(e.box[1] - top) < height + 48),
    );
    let role: Role = "unknown";
    if (width * height > w * h * 0.33) role = "background";
    else if (ratio > 4 || ratio < 0.24) role = "decoration";
    else if (
      repeated ||
      /logo|徽标/i.test(String(x.alt)) ||
      (upper && ratio > 1.6)
    )
      role = "logo";
    else if (
      !p.doc.profile.photo &&
      near &&
      upper &&
      width >= 30 &&
      width <= 160 &&
      ratio >= 0.52 &&
      ratio <= 1.25 &&
      // Prefer the full portrait to a smaller overlapping PDF image layer.
      !pics.some((y) => {
        if (
          !x.box ||
          !y.box ||
          y.page !== x.page ||
          y === x ||
          Number(y.repeats) > 1 ||
          /logo|徽标/i.test(String(y.alt))
        )
          return false;
        const [a, b, c, d] = y.box;
        return (
          c <= 160 &&
          c / d >= 0.52 &&
          c / d <= 1.25 &&
          c * d > width * height * 1.1 &&
          a <= left + 1 &&
          b <= top + 1 &&
          a + c >= left + width - 1 &&
          b + d >= top + height - 1
        );
      })
    )
      role = "avatar";
    else if (!upper && width > 60) role = "content";
    if (role === "avatar") {
      p.doc.profile.photo = key;
      Object.assign(current(p).style, {
        width: Math.min(100, width),
        height: Math.min(140, Math.max(height, 24)),
        shape: "square",
        photo: x.box
          ? left > w / 2
            ? "right"
            : "left"
          : x.align === "left"
            ? "left"
            : "right",
      });
    }
    if (role === "background")
      p.diagnostics!.warnings.push(
        "可能包含背景和人物，已隔离。可在图片中设为头像并缩放取景，或删除后上传。",
      );
    return {
      key,
      role,
      position: role === "avatar" ? "start" : "hidden",
      width: Math.max(12, Math.min(540, width)),
      height: Math.max(12, Math.min(780, height)),
      x: 50,
      y: 50,
      zoom: 1,
    };
  });
  if (pics.some((_, i) => p.doc.graphics![i].position === "hidden"))
    p.diagnostics!.warnings.push(
      "非头像图片暂不排入正文，点击图片确认角色及显示位置。",
    );
}
