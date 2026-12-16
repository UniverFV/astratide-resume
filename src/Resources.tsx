import { useFile } from "./store";
import { Offline } from "./Offline";
import { Health } from "./Health";
import expected from "./core/expected.json";
import { signature } from "./core/signature";
import { record, resources } from "./diag";
import { Help } from "./Help";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { catalog, create as sample } from "./core/catalog";
import { project, type Project } from "./core/model";
import { db, insert } from "./storage";
const groups = [
  "核心编辑器",
  "模板预览",
  "本地数据库",
  "导入工作台",
  "Word 阅读器",
  "PDF 阅读器",
];
const state = create(() => ({
  values: groups.map(() => "未加载"),
  automatic: (() => {
    try {
      return localStorage.getItem("resources") !== "manual";
    } catch {
      return true;
    }
  })(),
  opening: false,
  error: "",
}));
const pending = new Map<number, Promise<void>>();
function status(i: number, v: string) {
  resources[groups[i]] = v;
  state.setState((s) => ({
    values: s.values.map((x, j) => (i === j ? v : x)),
  }));
}
async function probe(i: number) {
  if (i === 0)
    return (
      typeof crypto.randomUUID === "function" &&
      !!document.querySelector(".home")
    );
  if (i === 1)
    return (
      catalog.length === Object.keys(expected).length &&
      Object.entries(expected).every(
        ([id, hash]) =>
          catalog.some((x) => x.template.id === id) &&
          signature(sample(id)) === hash,
      )
    );
  if (i === 2) {
    if (!window.indexedDB) return false;
    await db.open();
    await db.files.count();
    return true;
  }
  if (!window.Worker) return false;
  if (i === 3)
    return typeof (await import("./import/Review")).default === "function";
  if (i === 4)
    return (
      typeof (await import("./import/word.js")).word === "function" &&
      !!window.DOMParser
    );
  const reader = await import("./import/pdf.js");
  await reader.checkWorker();
  return typeof reader.pdf === "function";
}
export function ready(i: number, force = false) {
  if (pending.has(i)) return pending.get(i)!;
  if (!force && state.getState().values[i] === "已就绪")
    return Promise.resolve();
  status(i, "正在加载");
  const start = performance.now();
  let timer: number;
  const job = Promise.race([
    probe(i),
    new Promise<never>((_, reject) => {
      timer = window.setTimeout(reject, 45000);
    }),
  ])
    .then(
      (ok) => {
        status(i, ok ? "已就绪" : "环境不支持");
        if (!ok) throw Error();
      },
      () => {
        status(
          i,
          i === 2
            ? "失败 · 请检查浏览器存储权限"
            : "失败 · 资源不可用，请检查网络并重试",
        );
        throw Error();
      },
    )
    .finally(() => {
      clearTimeout(timer);
      record(
        resources[groups[i]] === "已就绪" ? "resource" : "missing",
        Math.round(performance.now() - start),
      );
      pending.delete(i);
    });
  pending.set(i, job);
  return job;
}
const attempt = (i: number) => ready(i, true).catch(() => {});
async function loadAll(auto = false) {
  for (let i = auto ? 3 : 0; i < groups.length; i++) {
    if (auto && !state.getState().automatic) return;
    await attempt(i);
  }
}
export function Resources() {
  const [intent, signal] = useState(false);
  useEffect(() => {
    const wake = () => signal(true);
    window.addEventListener("import-intent", wake);
    return () => window.removeEventListener("import-intent", wake);
  }, []);
  const s = state(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    for (let i = 0; i < 3; i++) void attempt(i);
  }, []);
  useEffect(() => {
    const n = navigator as Navigator & {
      connection?: { saveData: boolean; effectiveType: string };
    };
    if (
      !intent ||
      !s.automatic ||
      innerWidth < 768 ||
      navigator.hardwareConcurrency < 4 ||
      n.connection?.saveData ||
      /2g|3g/.test(n.connection?.effectiveType ?? "")
    )
      return;
    if (!window.requestIdleCallback) return;
    let handle = 0,
      stopped = false;
    function schedule(i: number) {
      if (stopped || i >= groups.length || document.hidden || !navigator.onLine)
        return;
      handle = requestIdleCallback(
        async () => {
          if (
            stopped ||
            document.hidden ||
            !state.getState().automatic ||
            !navigator.onLine
          )
            return;
          if (useFile.getState().p) return;

          await attempt(i);
          schedule(i + 1);
        },
        { timeout: 1500 },
      );
    }
    const start = () => {
      cancelIdleCallback(handle);
      schedule(3);
    };
    if (document.readyState === "complete") start();
    window.addEventListener("load", start);
    window.addEventListener("online", start);
    document.addEventListener("visibilitychange", start);
    return () => {
      stopped = true;
      cancelIdleCallback(handle);
      window.removeEventListener("load", start);
      window.removeEventListener("online", start);
      document.removeEventListener("visibilitychange", start);
    };
  }, [s.automatic, intent]);
  return (
    <>
      <button
        className="btn"
        onClick={() => {
          signal(true);
          ref.current?.showModal();
        }}
      >
        资源管理
        {s.values.some((v) => /失败|不支持/.test(v))
          ? " ⚠"
          : s.values.includes("正在加载")
            ? " …"
            : ""}
      </button>
      {(s.opening || s.error) && (
        <div role="status" className="opening">
          {s.error && <Help />}
          {s.opening ? "正在准备模板…" : s.error}
        </div>
      )}
      <dialog className="panel3" ref={ref}>
        <button
          className="btn"
          style={{ float: "right" }}
          onClick={() => ref.current?.close()}
        >
          关闭资源管理
        </button>
        <h2>资源管理</h2>
        <Offline />
        <Help />
        <label>
          <input
            type="checkbox"
            checked={s.automatic}
            onChange={(e) => {
              const automatic = e.target.checked;
              state.setState({ automatic });
              try {
                localStorage.setItem(
                  "resources",
                  automatic ? "auto" : "manual",
                );
              } catch {}
            }}
          />{" "}
          自动加载 · 关闭后手动加载
        </label>
        <Health />
        {groups.map((x, i) => (
          <div className="resourceRow" key={x}>
            <b>{x}</b>
            <small>{s.values[i]}</small>
            <button
              className="btn"
              disabled={s.values[i] === "正在加载"}
              onClick={() => void attempt(i)}
            >
              {s.values[i] === "已就绪"
                ? "重新检测"
                : s.values[i].startsWith("失败")
                  ? "重试"
                  : "加载"}
            </button>
          </div>
        ))}
        <p>
          就绪表示本次会话的组件已通过检测。文档所需字库等仍可能按需加载，不代表已永久缓存。文件在本机处理。
        </p>
        <button className="primary" onClick={() => void loadAll()}>
          加载全部资源
        </button>
      </dialog>
    </>
  );
}
export async function launchTemplate(
  make: () => Project,
  enter: (p: Project) => void,
) {
  if (state.getState().opening) return;
  state.setState({ opening: true, error: "" });
  try {
    await Promise.all([ready(0), ready(1), ready(2)]);
    record("open");
    const p = project.parse(make());
    if (
      Object.hasOwn(expected, p.doc.templateId) &&
      signature(p) !== expected[p.doc.templateId as keyof typeof expected]
    )
      throw Error();
    if (!p.doc.sections.length) throw Error();
    enter(await insert(p));
  } catch {
    record("template");
    state.setState({ error: "模板未能打开，请在资源管理中重新检测后再试。" });
    throw Error("初始化失败");
  } finally {
    state.setState({ opening: false });
  }
}
export function manual(i: number) {
  return !state.getState().automatic && state.getState().values[i] !== "已就绪";
}
