import type { CSSProperties } from "react";
import type { Local, Project } from "./core/model";
export function format(x?: Local): CSSProperties {
  if (!x) return {};
  const style: CSSProperties = {};
  if (x.cn || x.en)
    style.fontFamily =
      (x.en ?? "var(--en)") + ", " + (x.cn ?? "var(--cn)") + ", sans-serif";
  if (x.size) style.fontSize = x.size + "pt";
  if (x.ink) style.color = x.ink;
  if (x.align) style.textAlign = x.align;
  if (x.bold != null) style.fontWeight = x.bold ? 700 : 400;
  if (x.italic != null) style.fontStyle = x.italic ? "italic" : "normal";
  if (x.underline != null || x.strike != null)
    style.textDecoration =
      [x.underline ? "underline" : "", x.strike ? "line-through" : ""]
        .join(" ")
        .trim() || "none";
  return style;
}
export function target(
  p: Project,
  el: HTMLElement,
  write = false,
): Local | undefined {
  const info = el.closest<HTMLElement>("[data-info]")?.dataset.info as
    "name" | "role" | "contact" | undefined;
  if (info) {
    const profile = p.doc.profile;
    if (write) (profile.styles ??= {})[info] ??= {};
    return profile.styles?.[info] ?? {};
  }
  const s = p.doc.sections.find(
    (x) =>
      x.id ===
      (el.closest<HTMLElement>("[data-mobile-section]")?.dataset
        .mobileSection ??
        el.closest<HTMLElement>("[data-section]")?.dataset.section),
  );
  if (!s) return;
  if (el.closest("h2")) {
    if (write) s.titleStyle ??= {};
    return s.titleStyle ?? {};
  }
  const [id, key] = (
    el.closest<HTMLElement>("[data-mobile-field]")?.dataset.mobileField ??
    el.closest<HTMLElement>("[data-field]")?.dataset.field ??
    ""
  ).split(":");
  return s.items
    .find((b) => b.id === id)
    ?.fields.find((f) => (f.fid ?? f.role) === key);
}
