import { Theme } from "./Theme";
import { Monitor } from "./Health";
import { watch } from "./Fit";
import { Help } from "./Help";
import { Tips } from "./Guide";
import { usePages } from "./Pages";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  Plus,
  PenLine,
  Eye,
  RotateCcw,
  Redo2,
  Undo2,
  PanelLeft,
  PanelRight,
  HardDrive,
  Minus,
  Maximize,
} from "lucide-react";
import { Sheet, excess, printSheet } from "./Sheet";
import { Sections } from "./Sections";
import { Settings } from "./Settings";
import { Tools } from "./Rich";
import { useFile, open, dirty, edit, history, save } from "./store";
import { backup } from "./storage";
import { type Project } from "./core/model";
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

export default function Studio({
  p,
  initial,
}: {
  p: Project;
  initial: boolean;
}) {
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
