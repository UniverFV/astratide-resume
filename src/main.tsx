import { lazy, Suspense } from "react";
import { UpdateNotice } from "./Offline";
import { Theme } from "./Theme";
import { Fit, Poster } from "./Fit";
import { record } from "./diag";
import { Help } from "./Help";
import { Resources, launchTemplate } from "./Resources";
import { Wizard } from "./Guide";
import { Downloads, RepoLink } from "./Downloads";
import downloads from "./downloads.json";
const Crop = lazy(() => import("./Crop").then((m) => ({ default: m.Crop })));
import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Download,
  Plus,
  Copy,
  Trash2,
  PenLine,
  Eye,
  HardDrive,
  Upload,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";

const Studio = lazy(() => import("./Studio"));
const Sheet = lazy(() => import("./Sheet").then((x) => ({ default: x.Sheet })));

import { useFile, open } from "./store";
import {
  recent,
  insert,
  previous,
  backup,
  restore,
  erase,
  commit,
} from "./storage";
import { ImportButton, ImportHost } from "./import/Start";
import { Gallery, SampleNote } from "./Gallery";
import { catalog, create, label } from "./core/catalog";
import { migrate, type Project } from "./core/model";
import "./style.css";
import "./upgrade.css";
import "./responsive.css";
function fail(e: unknown) {
  alert(
    e instanceof Error && e.message.includes("冲突")
      ? e.message
      : "操作失败，请检查数据格式、版本、存储空间或刷新重试。",
  );
}
function run(fn: () => Promise<unknown>) {
  void fn().catch(fail);
}

function Thumb({ p }: { p: Project }) {
  return (
    <Suspense fallback={<span>正在准备预览…</span>}>
      <Fit>
        <Sheet p={p} />
      </Fit>
    </Suspense>
  );
}
function Library({
  enter,
}: {
  enter: (p: Project, preview?: boolean) => void;
}) {
  const [limit, more] = useState(8),
    [total, count] = useState<number>();
  const [files, set] = useState<Project[]>([]),
    [bad, broken] = useState<Project[]>([]),
    [error, report] = useState(false);
  async function load() {
    const ok: Project[] = [],
      invalid: Project[] = [];
    const page = await recent(limit);
    count(page.total);
    for (const raw of page.rows) {
      try {
        ok.push(migrate(raw));
      } catch {
        invalid.push(raw);
      }
    }
    set(ok.sort((a, b) => b.doc.updated - a.doc.updated));
    broken(invalid);
  }
  useEffect(() => {
    load().catch(() => (record("read"), report(true)));
  }, [limit]);
  return (
    <div className="home">
      <nav>
        <div className="wrap flex items-center gap-3">
          <div className="wordmark">
            <img className="orbit" alt="" src="./brand/mark.svg" />
            <b>
              星汐简历制作器<small lang="en">Astratide Resume</small>
            </b>
          </div>
          <RepoLink />
          <span className="sep" />
          <Gallery enter={enter} />
          <ImportButton />
          <Downloads />
          <Resources />
          <Help />
          <Theme />
          <div className="grow" />
          <span
            className="muted flex items-center gap-2"
            title="数据仅保存在此浏览器"
          >
            <HardDrive />
            数据仅保存在此浏览器
          </span>
          <label className="btn">
            <Upload />
            恢复备份
            <input
              hidden
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) run(async () => enter(await restore(f)));
              }}
            />
          </label>
        </div>
      </nav>
      <main className="wrap">
        <p className="motto">让每一份简历，都拥有属于自己的模样。</p>
        <div className="flex justify-between items-center">
          <h1>
            我的简历 <small>{total ?? "…"}</small>
          </h1>
          <div className="ways">
            <Wizard enter={enter} />{" "}
            <button
              className="btn"
              onClick={() =>
                run(async () => enter(await insert(create("academic", true))))
              }
            >
              <Plus />
              新建空白简历
            </button>
          </div>
        </div>
        {error && <p role="alert">无法打开本地数据库，请检查浏览器权限。</p>}
        {bad.map((x, i) => (
          <div key={i}>
            数据异常或来自新版{" "}
            <button onClick={() => run(async () => backup(x))}>
              下载原始备份
            </button>
            <button
              onClick={() =>
                run(async () =>
                  enter(await insert(await previous(x.doc.id), true)),
                )
              }
            >
              恢复上一版本为副本
            </button>
          </div>
        ))}
        {total === undefined && !error && (
          <p role="status">正在读取本机简历…</p>
        )}
        {total === 0 && (
          <p className="muted">
            选择下方模板开始编辑，或从一张空白 A4 纸开始。
          </p>
        )}
        <div className="grid cards">
          {files.slice(0, limit).map((p) => (
            <div key={p.doc.id} className="saved">
              <button className="open" onClick={() => enter(p)}>
                <Thumb p={p} />
                <span className="truncate">{p.doc.name || "未命名简历"}</span>
                <ChevronRight />
              </button>
              <div className="muted">
                {label(p.doc.templateId)} ·{" "}
                {new Date(p.doc.updated).toLocaleString("zh-CN")}
              </div>
              <div className="flex justify-between">
                <button title="预览" onClick={() => enter(p, true)}>
                  <Eye />
                </button>
                <button
                  title="重命名"
                  onClick={() => {
                    const name = prompt("简历名称", p.doc.name);
                    if (name)
                      run(async () => {
                        await commit(
                          {
                            ...p,
                            rev: p.rev + 1,
                            doc: { ...p.doc, name, updated: Date.now() },
                          },
                          p.rev,
                        );
                        await load();
                      });
                  }}
                >
                  <PenLine />
                </button>
                <button
                  title="复制简历"
                  onClick={() =>
                    run(async () => {
                      await insert(p, true);
                      await load();
                    })
                  }
                >
                  <Copy />
                </button>
                <button
                  title="下载 JSON 备份"
                  onClick={() => run(async () => backup(p))}
                >
                  <HardDrive />
                </button>
                <button
                  title="删除简历"
                  onClick={() => {
                    if (
                      confirm(
                        "永久删除「" +
                          p.doc.name +
                          "」及其上次快照？建议先备份。",
                      )
                    )
                      run(async () => {
                        await erase(p.doc.id, p.rev);
                        await load();
                      });
                  }}
                >
                  <Trash2 />
                </button>
                <button
                  title="导出 PDF"
                  onClick={() => {
                    run(async () => {
                      const [, sheet] = await Promise.all([
                        import("./Studio"),
                        import("./Sheet"),
                      ]);
                      enter(p, true);
                      requestAnimationFrame(() => run(sheet.printSheet));
                    });
                  }}
                >
                  <Download />
                </button>
              </div>
            </div>
          ))}
        </div>
        {total !== undefined && limit < total && (
          <button className="btn" onClick={() => more(limit + 8)}>
            显示更多简历（剩余 {total - limit}）
          </button>
        )}
        <h2>从模板快速新建</h2>
        <div className="grid cards">
          {catalog.map((r, i) => (
            <button
              className="card"
              key={r.template.id}
              onClick={() =>
                run(() => launchTemplate(() => create(r.template.id), enter))
              }
            >
              <div className="sample">
                <Poster id={r.template.id} priority={i === 0 && total === 0} />
              </div>
              <div className="flex items-center">
                <div className="grow">
                  <b>{r.label}</b>
                  <div className="muted">{r.description}</div>
                </div>
                <ArrowUpRight />
              </div>
            </button>
          ))}
        </div>
        <section className="supportProject">
          <div>
            <h2>免费使用，始终开源</h2>
            <p>
              如果星汐简历制作器对你有所帮助，欢迎在 GitHub 上点亮一颗
              Star，你的支持是项目持续更新的动力。
            </p>
          </div>
          <RepoLink footer />
        </section>
        <SampleNote />
        <p className="muted text-xs">
          为获得最佳使用体验，推荐在电脑端使用最新版 Chrome 或 Microsoft Edge
          浏览器。本应用已适配手机和平板，复杂排版及 PDF 导出建议在电脑端完成。
        </p>
        <p className="muted text-xs">
          关于 · Astratide Resume {downloads.version} ·
          从文档到简历，自由编辑，轻松重建。
        </p>
      </main>
    </div>
  );
}
function App() {
  const p = useFile((s) => s.p),
    [preview, P] = useState(false);
  return (
    <ImportHost>
      {p ? (
        <Suspense fallback={<p role="status">正在加载编辑器…</p>}>
          <Studio p={p} initial={preview} />
          <Crop />
        </Suspense>
      ) : (
        <Library
          enter={(p, v = false) => {
            P(v);
            open(p);
          }}
        />
      )}
    </ImportHost>
  );
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    record("render");
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main>
        显示异常，请先备份再刷新。
        <Help />
        <Theme />
        <button onClick={() => run(async () => backup(useFile.getState().p))}>
          下载当前数据
        </button>
        <button onClick={() => location.reload()}>刷新</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <UpdateNotice />
    <App />
  </Boundary>,
);
