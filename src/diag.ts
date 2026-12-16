import { catalog } from "./core/catalog";
import d from "./downloads.json";
import type { Project } from "./core/model";
const events: { time: number; event: string; ms?: number }[] = [];
export function record(
  event:
    | "script"
    | "promise"
    | "resource"
    | "missing"
    | "storage"
    | "render"
    | "open"
    | "import"
    | "save"
    | "repair"
    | "template"
    | "read",
  ms?: number,
) {
  events.push({ time: Date.now(), event, ms });
  if (events.length > 32) events.shift();
}
window.addEventListener(
  "error",
  (e) => record(e instanceof ErrorEvent ? "script" : "missing"),
  true,
);
window.addEventListener("unhandledrejection", () => record("promise"));
window.addEventListener("save-failed", () => record("storage"));
export const resources: Record<string, string> = {};
export const pref = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
export function remember(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
export function geometry(p?: Project | null) {
  const el =
    document.querySelector<HTMLElement>(".stage .paper,.compare .paper") ??
    document.querySelector<HTMLElement>(".proof .paper,.open .paper");
  if (!el) return null;
  const outer =
    el.closest<HTMLElement>(".stage,.fitPaper,.thumb,.compare>div>div") ??
    el.parentElement!;
  const box = (x: HTMLElement) => [
    x.clientWidth,
    x.clientHeight,
    x.getBoundingClientRect().width,
    x.getBoundingClientRect().height,
  ];
  const nodes = (sel: string) =>
    Array.from(el.querySelectorAll<HTMLElement>(sel));
  const sections = p?.doc.sections.filter((x) => !x.hidden),
    entries = sections?.flatMap((x) => x.items),
    fields = entries?.flatMap((x) => x.fields.filter((y) => !y.hidden));
  const actual = ["[data-section]", "[data-entry]", "[data-field]"].map(
    (s) => nodes(s).length,
  );
  const rect = el.getBoundingClientRect(),
    scale = rect.width / el.offsetWidth;
  const imgs = Array.from(el.querySelectorAll("img"));
  return {
    expected: [sections?.length, entries?.length, fields?.length],
    actual,
    paper: box(el),
    container: box(outer),
    scale,
    transform: getComputedStyle(el.closest(".scale") ?? el).transform,
    overflow:
      el.scrollWidth > el.clientWidth + 2 ||
      (!!el.closest(".fitPaper,.thumb") && rect.width > outer.clientWidth + 2),
    zero:
      !rect.height ||
      !scale ||
      nodes("[data-section],[data-field]").some(
        (n) =>
          !!n.textContent?.trim() &&
          !n.classList.contains("blankDate") &&
          (!n.offsetWidth || !n.offsetHeight),
      ),
    pages: Number(el.dataset.pages || 1),
    unsafe: el.dataset.unsafe === "true",
    images: imgs.length,
    missing: imgs.filter((i) => i.complete && !i.naturalWidth).length,
  };
}
export function diagnose(p?: Project | null) {
  const v = window.visualViewport,
    n = navigator as Navigator & { connection?: { effectiveType: string } },
    ua = n.userAgent;
  return {
    app: d.version,
    build: "1.0.0-release",
    mode: (import.meta as ImportMeta & { env?: { DEV: boolean } }).env?.DEV
      ? "开发"
      : location.origin === new URL(d.online).origin
        ? "在线"
        : location.origin === "http://127.0.0.1:48151"
          ? "本机 48151（可能为便携版）"
          : "未知",
    page:
      ["review", "gallery", "workspace", "home"].find((c) =>
        document.querySelector("." + c),
      ) || "未知",
    browser: ua.match(/(?:Edg|CriOS|Firefox|FxiOS|Chrome|Version)\/[\d.]+/g),
    system: ua.match(
      /(?:Windows NT|Android|Mac OS X|CPU OS|iPhone OS|Linux)[ \d._]*/,
    )?.[0],
    viewport: [innerWidth, innerHeight],
    visual: v && [v.width, v.height, v.scale],
    orientation: screen.orientation?.type,
    dpr: devicePixelRatio,
    touch: n.maxTouchPoints > 0,
    dark: matchMedia("(prefers-color-scheme: dark)").matches,
    theme: document.documentElement.dataset.theme || "light",
    compat: document.documentElement.dataset.compat === "true",
    network: [n.onLine, n.connection?.effectiveType],
    features: {
      ...Object.fromEntries(
        [
          "container-type:inline-size",
          "width:1cqw",
          "transform:scale(calc(1px / 1px))",
          "zoom:1",
          "transform:scale(1)",
        ].map((x) => [x, CSS.supports(x)]),
      ),
      ...Object.fromEntries(
        [
          "ResizeObserver",
          "Worker",
          "indexedDB",
          "visualViewport",
          "print",
        ].map((x) => [
          x,
          (() => {
            try {
              return !!Reflect.get(window, x);
            } catch {
              return false;
            }
          })(),
        ]),
      ),
      fonts: document.fonts?.status,
      decode: "decode" in Image.prototype,
    },
    resources: { ...resources },
    posters: {
      elements: document.querySelectorAll(".poster img").length,
      failed: document.querySelectorAll(".poster span").length,
    },
    template: p?.diagnostics
      ? "导入"
      : p
        ? catalog.some((t) => t.template.id === p.doc.templateId)
          ? "内置"
          : "个人或重建"
        : undefined,
    render: geometry(p),
    events: events.slice(),
  };
}
