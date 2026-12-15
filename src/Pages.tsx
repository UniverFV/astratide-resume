import { useLayoutEffect, useRef } from "react";
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { create } from "zustand";
import { edit } from "./store";
import { current, type Project } from "./core/model";
const views = new WeakMap<HTMLElement, EditorView>();
const key = new PluginKey<DecorationSet>("paperSpacers");
export const pageExtension = Extension.create({
  name: "paperSpacers",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key,
        view(view) {
          views.set(view.dom, view);
          return {
            destroy() {
              views.delete(view.dom);
            },
          };
        },
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            return (
              tr.getMeta(key) ?? (tr.docChanged ? DecorationSet.empty : old)
            );
          },
        },
        props: { decorations: (s) => key.getState(s) },
      }),
    ];
  },
});
const A4 = (297 * 96) / 25.4;
const state = create(() => ({ count: 1, unsafe: false }));
export const usePages = state;
function reset(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-shift]").forEach((el) => {
    el.style.borderBlockStart = "";
    delete el.dataset.shift;
  });
  root.querySelectorAll<HTMLElement>(".tiptap").forEach((el) => {
    const v = views.get(el);
    if (v && key.getState(v.state) !== DecorationSet.empty)
      v.dispatch(v.state.tr.setMeta(key, DecorationSet.empty));
  });
  root.querySelectorAll(".staticGap").forEach((el) => el.remove());
}
function marker(height: number) {
  const e = document.createElement("span");
  e.className = "staticGap";
  e.style.cssText = "display:block;pointer-events:none;height:" + height + "px";
  return e;
}
// Find the first glyph of the overflowing line without rewriting the document.
function splitLine(p: HTMLElement, limit: number, ratio: number, gap: number) {
  const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT),
    r = document.createRange();
  while (walk.nextNode()) {
    const n = walk.currentNode as Text;
    if (!n.length) continue;
    const box = (i: number) => {
      r.setStart(n, i);
      r.setEnd(n, i + 1);
      return r.getBoundingClientRect();
    };
    if (box(n.length - 1).bottom <= limit) continue;
    let lo = 0,
      hi = n.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (box(mid).bottom > limit) hi = mid;
      else lo = mid + 1;
    }
    const h = Math.max(1, (gap - box(lo).top) / ratio);
    const view = views.get(p.closest<HTMLElement>(".tiptap")!);
    if (view) {
      const pos = view.posAtDOM(n, lo);
      const decoration = Decoration.widget(pos, () => marker(h), {
        side: -1,
        ignoreSelection: true,
      });
      const ds = key.getState(view.state)!.add(view.state.doc, [decoration]);
      view.dispatch(view.state.tr.setMeta(key, ds));
    } else {
      r.setStart(n, lo);
      r.collapse(true);
      r.insertNode(marker(h));
    }
    return true;
  }
  return false;
}
function arrange(root: HTMLElement, p: Project) {
  const flow = root.querySelector<HTMLElement>(".flow")!,
    cfg = p.doc.pages;
  reset(flow);
  const scale = (cfg?.scale ?? 100) / 100;
  flow.style.zoom = String(scale);
  const rect = root.getBoundingClientRect(),
    pixel = rect.width / ((210 * 96) / 25.4),
    unit = scale * pixel;
  const margin = current(p).layout.margin,
    top = Math.max(9, ((margin[0] * 4) / 3) * scale),
    bottom = Math.max(12, ((margin[2] * 4) / 3) * scale);
  const y = (el: Element) =>
    (el.getBoundingClientRect().top - rect.top) / pixel;
  const end = (el: Element) =>
    (el.getBoundingClientRect().bottom - rect.top) / pixel;
  const room = A4 - top - bottom - 6;
  let unsafe = false;
  if (cfg?.mode === "multi") {
    const push = (el: HTMLElement, target: number) => {
      el.dataset.shift = "1";
      el.style.setProperty("--breakTop", top / scale + "px");
      el.style.borderBlockStart =
        Math.ceil((target - y(el)) / scale) + "px solid transparent";
    };
    function place(el: HTMLElement, keep: number, force = false) {
      const start = y(el),
        page = Math.floor(start / A4),
        next = (page + 1) * A4;
      if (
        (force && start > page * A4 + top + 2) ||
        start + Math.min(room, keep) > next - bottom - 3
      ) {
        if (start > page * A4 + top + 2) push(el, next + top);
      } else if (page && start < page * A4 + top) push(el, page * A4 + top);
    }
    for (const el of flow.querySelectorAll<HTMLElement>(
      "section,article,.lineRow,.picture:not(.backdrop),.profile",
    )) {
      const h = end(el) - y(el);
      if (!h) continue;
      if (el.matches("section")) {
        const first = el.querySelector("article"),
          heading = el.querySelector("h2")!;
        const keep =
          first && end(first) - y(el) < Math.min(room, room * 0.52)
            ? end(first) - y(el)
            : end(heading) - y(el) + Math.min(54, h - (end(heading) - y(el)));
        place(el, keep, !!el.dataset.break || !!first?.dataset.break);
      } else if (el.matches("article")) {
        place(
          el,
          h > room * 0.52 ? Math.min(55, h) : h,
          !!el.dataset.break && !!el.previousElementSibling?.matches("article"),
        );
      } else if (el.matches(".lineRow") && h > room * 0.52) {
        const paras = el.querySelectorAll<HTMLElement>("p");
        if (!paras.length) {
          if (h > room) unsafe = true;
          else place(el, h);
          continue;
        }
        for (const para of paras) {
          const ph = end(para) - y(para);
          if (ph < room * 0.42) {
            place(para, ph);
            continue;
          }
          place(para, 45);
          let page = Math.floor(y(para) / A4);
          while (end(para) > (page + 1) * A4 - bottom - 3) {
            const next = ++page * A4;
            if (
              page > 200 ||
              !splitLine(
                para,
                rect.top + (next - bottom - 6) * pixel,
                unit,
                rect.top + (next + top + 5) * pixel,
              )
            ) {
              unsafe = true;
              break;
            }
          }
        }
      } else {
        if (h > room) unsafe = true;
        else place(el, h);
      }
    }
  }
  const height = end(flow);
  const count =
    cfg?.mode === "multi" ? Math.max(1, Math.ceil((height - 1) / A4)) : 1;
  if (flow.scrollWidth > flow.clientWidth + 1 || height > count * A4 + 1)
    unsafe = true;
  root.dataset.pages = String(count);
  root.dataset.unsafe = String(unsafe);
  root.style.minHeight = count * 297 + "mm";
  const layer = root.querySelector<HTMLElement>(".edges")!;
  if (layer.childElementCount !== count - 1) {
    layer.replaceChildren();
    for (let i = 1; i < count; i++) {
      const div = document.createElement("div");
      div.style.top = i * 297 + "mm";
      div.dataset.page = String(i + 1);
      layer.append(div);
    }
  }
  const prev = state.getState();
  if (
    root.closest(".workspace") &&
    (prev.count !== count || prev.unsafe !== unsafe)
  )
    state.setState({ count, unsafe });
}
export function useLayout(p: Project, live: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (!el.closest(".workspace,.review,.fitPaper")) return;
    let job = 0,
      closed = false;
    const render = () => {
      if (!closed) arrange(el, p);
    };
    const queue = () => {
      if (closed) return;
      cancelAnimationFrame(job);
      job = requestAnimationFrame(render);
    };
    render();
    if (document.fonts?.status === "loading") document.fonts.ready.then(queue);
    el.addEventListener("load", queue, true);
    el.addEventListener("repaginate", render);
    return () => {
      closed = true;
      cancelAnimationFrame(job);
      el.removeEventListener("load", queue, true);
      el.removeEventListener("repaginate", render);
    };
  }, [p, live]);
  return ref;
}
export function PagePanel({ p }: { p: Project }) {
  const pages = p.doc.pages ?? { mode: "single", scale: 100 },
    stats = state();
  const set = (mode: "multi" | "single", scale = pages.scale, key = "") =>
    edit((q) => (q.doc.pages = { mode, scale }), key);
  function fit() {
    const paper = document.querySelector<HTMLElement>(".workspace .paper")!;
    const copy = paper.cloneNode(true) as HTMLElement;
    copy.style.cssText +=
      ";position:fixed;visibility:hidden;top:0;left:0;min-height:0";
    const flow = copy.querySelector<HTMLElement>(".flow")!;
    reset(flow);
    copy.querySelector(".edges")?.remove();
    document.body.append(copy);
    let best = 30;
    try {
      for (let n = 100; n >= 30; n--) {
        flow.style.zoom = String(n / 100);
        if (
          flow.getBoundingClientRect().height <= A4 - 0.5 &&
          flow.scrollWidth <= flow.clientWidth + 1
        ) {
          best = n;
          break;
        }
      }
    } finally {
      copy.remove();
    }
    set("single", best);
  }
  return (
    <details open className="pagePanel">
      <summary>页面排版 · A4 · {stats.count} 页</summary>
      <div className="flex gap-1">
        {(["multi", "single"] as const).map((m) => (
          <button
            key={m}
            className={pages.mode === m ? "primary" : ""}
            onClick={() => set(m)}
          >
            {m === "multi" ? "多页模式" : "单页模式"}
          </button>
        ))}
      </div>
      <label>
        排版比例
        <input
          type="range"
          aria-label="整体排版比例"
          min={30}
          max={125}
          value={pages.scale}
          onChange={(e) => set(pages.mode, +e.target.value, "scale")}
        />
        {pages.scale}%
      </label>
      <button onClick={fit}>自动适配一页</button>
      <button onClick={() => set(pages.mode, 100)}>恢复 100%</button>
      {pages.scale * current(p).style.size < 800 && (
        <p className="warn">正文小于 8 pt，建议改用多页。</p>
      )}
      {stats.unsafe && (
        <p className="warn">超出页面，请降低比例或拆分过长字段。</p>
      )}
    </details>
  );
}
