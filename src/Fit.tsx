import { useLayoutEffect, useState, useRef, type ReactNode } from "react";
import { record } from "./diag";
export function watch(elements: HTMLElement[], measure: () => void) {
  let alive = true,
    frame = 0;
  const queue = () => {
    if (!alive || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      measure();
    });
  };
  const observer = window.ResizeObserver ? new ResizeObserver(queue) : null;
  for (const el of elements) {
    observer?.observe(el);
    el.addEventListener("load", queue, true);
  }
  const events = [
    "resize",
    "pageshow",
    "orientationchange",
    "measure-paper",
    "focus",
  ];
  for (const x of events) window.addEventListener(x, queue);
  window.visualViewport?.addEventListener("resize", queue);
  document.addEventListener("visibilitychange", queue);
  document.fonts?.ready.then(queue);
  let interval = 0;
  function mode() {
    clearInterval(interval);
    if (!observer || document.documentElement.dataset.compat === "true")
      interval = window.setInterval(() => {
        if (!document.hidden) queue();
      }, 900);
    queue();
  }
  mode();
  window.addEventListener("compat", mode);
  return () => {
    alive = false;
    clearInterval(interval);
    cancelAnimationFrame(frame);
    observer?.disconnect();
    for (const x of events) window.removeEventListener(x, queue);
    window.removeEventListener("compat", mode);
    window.visualViewport?.removeEventListener("resize", queue);
    document.removeEventListener("visibilitychange", queue);
    for (const el of elements) el.removeEventListener("load", queue, true);
  };
}
export function Fit({
  children,
  full = false,
}: {
  children: ReactNode;
  full?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [rev, R] = useState(0);
  useLayoutEffect(() => {
    const rerender = () => R((n) => n + 1);
    window.addEventListener("retry-view", rerender);
    return () => window.removeEventListener("retry-view", rerender);
  }, []);
  useLayoutEffect(() => {
    const root = ref.current!,
      paper = root.querySelector<HTMLElement>(".paper")!;
    function measure() {
      const width = parseFloat(getComputedStyle(root).width),
        original = parseFloat(getComputedStyle(paper).width);
      if (!(width > 0 && original > 0 && root.clientWidth)) return;
      const scale = Math.min(1, width / original);
      paper.style.transform = "scale(" + scale + ")";
      root.style.height =
        (full ? paper.offsetHeight : (original * 297) / 210) * scale + "px";
      root.dataset.fit = "ready";
    }
    measure();
    return watch([root, paper], measure);
  }, [full, children, rev]);
  return (
    <div
      key={rev}
      ref={ref}
      className={full ? "fitPaper" : "thumb"}
      inert={!full}
    >
      {children}
    </div>
  );
}
export function Poster({
  id,
  priority = false,
}: {
  id: string;
  priority?: boolean;
}) {
  const [failed, F] = useState(false),
    [retry, R] = useState(0);
  useLayoutEffect(() => {
    function reload() {
      if (failed) {
        R((n) => n + 1);
        F(false);
      }
    }
    window.addEventListener("reload-posters", reload);
    return () => window.removeEventListener("reload-posters", reload);
  }, [failed]);
  return (
    <div className="thumb poster">
      {failed ? (
        <span
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.click();
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            R((n) => n + 1);
            F(false);
          }}
        >
          预览加载失败 · 重试
        </span>
      ) : (
        <img
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          sizes="(max-width: 520px) 70vw, (max-width: 1024px) 38vw, 280px"
          srcSet={
            retry
              ? undefined
              : [320, 480, 560, 794]
                  .map(
                    (w) =>
                      "./previews/" +
                      id +
                      (w === 794 ? "" : "-" + w) +
                      ".webp " +
                      w +
                      "w",
                  )
                  .join(",")
          }
          width={794}
          height={1123}
          alt=""
          src={"./previews/" + id + ".webp" + (retry ? "?retry=" + retry : "")}
          onError={() => {
            record("missing");
            F(true);
          }}
        />
      )}
    </div>
  );
}
