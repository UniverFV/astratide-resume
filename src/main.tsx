import { Theme } from "./Theme";
import { Monitor } from "./Health";
import { Fit, Poster, watch } from "./Fit";
import { record } from "./diag";
import { Help } from "./Help";
import { Resources, launchTemplate } from "./Resources";
import { Wizard, Tips } from "./Guide";
import { Downloads, RepoLink } from "./Downloads";
import downloads from "./downloads.json";
import { usePages } from "./Pages";
import { Crop } from "./Crop";
import {
  Component,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  Download,
  Plus,
  Copy,
  Trash2,
  PenLine,
  Eye,
  RotateCcw,
  Redo2,
  Undo2,
  PanelLeft,
  PanelRight,
  HardDrive,
  Upload,
  Minus,
  ArrowUpRight,
  ChevronRight,
  Maximize,
} from "lucide-react";
import { Sheet, excess, printSheet } from "./Sheet";
import { Sections } from "./Sections";
import { Settings } from "./Settings";
import { Tools } from "./Rich";
import { useFile, open, dirty, edit, history, save } from "./store";
import {
  all,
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
    <Fit>
      <Sheet p={p} />
    </Fit>
  );
}
function Library({
  enter,
}: {
  enter: (p: Project, preview?: boolean) => void;
}) {
  const [files, set] = useState<Project[]>([]),
    [bad, broken] = useState<Project[]>([]),
    [error, report] = useState(false);
  async function load() {
    const ok: Project[] = [],
      invalid: Project[] = [];
    for (const raw of await all()) {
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
  }, []);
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
            我的简历 <small>{files.length}</small>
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
        {!files.length && (
          <p className="muted">
            选择下方模板开始编辑，或从一张空白 A4 纸开始。
          </p>
        )}
        <div className="grid cards">
          {files.map((p) => (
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
                    enter(p, true);
                    requestAnimationFrame(() => run(printSheet));
                  }}
                >
                  <Download />
                </button>
              </div>
            </div>
          ))}
        </div>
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
                <Poster id={r.template.id} />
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
          关于 · Astratide Resume {downloads.version} ·
          从文档到简历，自由编辑，轻松重建。
        </p>
      </main>
    </div>
  );
}
function Studio({ p, initial }: { p: Project; initial: boolean }) {
  const { status, past, future } = useFile(),
    [preview, toggle] = useState(initial),
    [left, L] = useState(true),
    [drawer, setDrawer] = useState(""),
    [right, R] = useState(true),
    [zoom, Z] = useState(0),
    [fit, F] = useState(0.9),
    [over, O] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = stage.current!,
      paper = box.querySelector<HTMLElement>(".paper")!;
    const measure = () => {
      F(Math.max(0.3, Math.min(1, (box.clientWidth - 52) / 794)));
      O(excess(paper));
    };
    measure();
    return watch([box, paper], measure);
  }, [p, preview]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !e.isComposing &&
        (e.ctrlKey || e.metaKey) &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        history(e.shiftKey || e.key.toLowerCase() === "y");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const scale = zoom || fit;
  const pages = usePages();
  return (
    <div
      className="workspace"
      data-drawer={drawer}
      onFocusCapture={(ev) => {
        if (ev.target.closest(".stage") && innerWidth < 1200) setDrawer("");
      }}
    >
      <nav className="bar">
        <b className="brand" title="星汐简历制作器">
          <img className="orbit" alt="" src="./brand/mark.svg" />
          Astratide Resume
        </b>
        <button
          title="我的简历"
          onClick={() => {
            if (dirty()) {
              if (
                status.includes("失败") &&
                confirm("尚未保存。放弃未保存的更改并返回？")
              )
                open(null);
              else if (!status.includes("失败")) alert("正在保存，请稍后返回");
              return;
            }
            open(null);
          }}
        >
          <ArrowLeft />
        </button>
        <input
          className="name"
          aria-label="简历名称"
          value={p.doc.name}
          onChange={(e) => edit((q) => (q.doc.name = e.target.value), "name")}
        />
        <small className={status.includes("失败") ? "warn" : ""} role="status">
          {status}
        </small>
        {status.includes("失败") && (
          <button onClick={save}>
            <RotateCcw />
            重试
          </button>
        )}
        <div className="grow" />
        <button title="撤销" disabled={!past.length} onClick={() => history()}>
          <Undo2 />
        </button>
        <button
          title="重做"
          disabled={!future.length}
          onClick={() => history(true)}
        >
          <Redo2 />
        </button>
        <button
          title="下载 JSON 备份"
          onClick={() => run(async () => backup(p))}
        >
          <HardDrive />
        </button>
        <button className="btn" onClick={() => toggle(!preview)}>
          {preview ? (
            <>
              <PenLine />
              编辑
            </>
          ) : (
            <>
              <Eye />
              预览
            </>
          )}
        </button>
        <button className="primary" onClick={() => run(printSheet)}>
          <Download />
          导出 PDF
        </button>
      </nav>
      <div className="bar sub">
        <Help />
        <Theme />
        {!preview && (
          <>
            <button title="模块面板" onClick={() => L(!left)}>
              <PanelLeft />
            </button>
            <Tools />
          </>
        )}
        <div className="grow" />
        <button title="缩小" onClick={() => Z(Math.max(0.3, scale - 0.1))}>
          <Minus />
        </button>
        {Math.round(scale * 100)}%
        <button title="放大" onClick={() => Z(Math.min(2, scale + 0.1))}>
          <Plus />
        </button>
        <button title="适宽" onClick={() => Z(0)}>
          <Maximize />
        </button>
        {!preview && (
          <button title="样式面板" onClick={() => R(!right)}>
            <PanelRight />
          </button>
        )}
      </div>
      <div className="dock">
        {["模块", "编辑", "样式", "预览"].map((x) => (
          <button
            key={x}
            aria-pressed={preview ? x === "预览" : (drawer || "编辑") === x}
            onClick={() => {
              toggle(x === "预览");
              setDrawer(
                x === "模块" || x === "样式" ? (drawer === x ? "" : x) : "",
              );
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <Monitor />
      <div className="desk">
        {(left || drawer === "模块") && !preview && <Sections p={p} />}
        <div className="center">
          {!preview && <Tips p={p} />}
          <div className="stage" ref={stage}>
            <div
              className="scale"
              style={{
                transform: "scale(" + scale + ")",
                transformOrigin: "top left",
                width: "210mm",
                marginLeft: "max(0px, calc(50% - " + scale * 105 + "mm))",
                marginBottom: pages.count * 297 * (scale - 1) + "mm",
              }}
            >
              <Sheet p={p} live={!preview} />
              {over > 0 && <div className="boundary" />}
            </div>
          </div>
          <footer className={over ? "warn" : ""}>
            {over
              ? "超出 A4 约 " +
                over +
                " mm · 请调整字号、间距或边距，当前无法导出"
              : "A4　210 × 297 mm　 · 　" + pages.count + " 页"}
          </footer>
        </div>
        {(right || drawer === "样式") && !preview && <Settings p={p} />}
      </div>
    </div>
  );
}
function App() {
  const p = useFile((s) => s.p),
    [preview, P] = useState(false);
  return (
    <ImportHost>
      {p ? (
        <Studio p={p} initial={preview} />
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
    <App />
    <Crop />
  </Boundary>,
);
