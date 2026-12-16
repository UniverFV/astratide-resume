import { Crop } from "../Crop";
import { watch } from "../Fit";
import { record } from "../diag";
import { Help } from "../Help";
import { photoDialog, PhotoEditor } from "../Photos";
import { useState, useRef, useEffect, useMemo } from "react";
import { parseFile, type Parsed } from "./engine";
import { limits } from "./limits";
import { draft, open, useFile, history, edit } from "../store";
import { db, all, insert } from "../storage";
import {
  projectStyle,
  personal,
  sample,
  install,
  type Personal,
} from "../core/library";
import { catalog, create } from "../core/catalog";
import { current, migrate, type Project } from "../core/model";
import { Sheet, excess } from "../Sheet";
import { Settings } from "../Settings";
import { Sections } from "../Sections";
import { Correction } from "./Correction";
import "./review.css";
function Original({ d, page }: { d: Parsed; page: number }) {
  function inspect(i: number) {
    const key = "img" + i;
    if (!useFile.getState().p?.assets[key]) {
      alert("这张图片已从初稿删除，可撤销删除或重新识别。");
      return;
    }
    photoDialog(key);
  }
  if (d.images.length)
    return (
      <div style={{ position: "relative", width: "210mm" }}>
        <img className="pdfPage" src={d.images[page]} alt="PDF 原页" />
        {d.ir.elements
          .filter((e) => e.url)
          .map((e, i) => {
            if (e.page !== page || !e.box) return null;
            const [x, y, w, h] = e.box,
              [W, H] = d.ir.pages[page].size;
            return (
              <button
                title="校对原图"
                className="imageHit"
                key={i}
                onClick={() => inspect(i)}
                style={{
                  position: "absolute",
                  top: (y / H) * 100 + "%",
                  left: (x / W) * 100 + "%",
                  width: (w / W) * 100 + "%",
                  height: (h / H) * 100 + "%",
                }}
              />
            );
          })}
      </div>
    );
  const cols = d.ir.columns ?? [1];
  return (
    <div
      className="wordPage"
      style={{
        padding: d.ir.margin
          ?.map((x) => Math.max(0, Math.min(x, 90)) + "pt")
          .join(" "),
      }}
    >
      {d.ir.elements
        .filter((x) => x.url)
        .map((x, i) => (
          <img
            key={i}
            onClick={() => inspect(i)}
            title="校对原图"
            src={String(x.url)}
            style={{
              float: x.align === "left" ? "left" : "right",
              width: Math.min(180, Number(x.width) || 45) + "pt",
            }}
          />
        ))}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: cols.map((x) => x + "fr").join(" "),
        }}
      >
        {[-1, ...cols.keys()].map((k) => (
          <div
            key={k}
            style={{
              gridColumn: k < 0 ? "1/-1" : undefined,
              background: (d.ir as any).background?.[k],
            }}
          >
            {d.ir.elements
              .filter((x) => x.text && x.track === k)
              .map((x: any) => (
                <div
                  key={x.id}
                  style={{
                    whiteSpace: "pre-wrap",
                    fontSize: Math.min(x.size || 11, 48) + "pt",
                    fontWeight: x.bold ? 700 : 400,
                    fontStyle: x.italic ? "italic" : "normal",
                    textDecoration: x.underline ? "underline" : "",
                    color: x.ink,
                    borderBottom: x.rule ? "1px solid" : undefined,
                    marginTop: Math.min(60, x.before || 0) + "pt",
                    marginBottom: Math.min(60, x.after || 0) + "pt",
                    paddingLeft: Math.min(x.inset || 0, 25) + "pt",
                    textAlign:
                      x.align === "center"
                        ? "center"
                        : x.align === "right"
                          ? "right"
                          : "left",
                    lineHeight: Math.min(
                      3,
                      Math.max(1.1, x.line * 1.5 || 1.45),
                    ),
                  }}
                >
                  {x.bullet ? "• " : ""}
                  {x.text}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
import { manual, ready } from "../Resources";
export default function Review({ close }: { close: () => void }) {
  const [tab, setTab] = useState(1);
  const { p, past, future } = useFile(),
    [file, F] = useState<File>(),
    [data, D] = useState<Parsed>(),
    [busy, B] = useState(""),
    [error, E] = useState(""),
    [mode, M] = useState("完整简历"),
    [zoom, Z] = useState(
      innerWidth < 1200
        ? Math.min(1, (innerWidth - 32) / 794)
        : Math.max(0.35, Math.min(0.8, (innerWidth - 360) / 1600)),
    ),
    [page, P] = useState(0),
    [panel, T] = useState("结构"),
    [both, A] = useState(false),
    [users, U] = useState<Personal[]>([]),
    [files, H] = useState<Project[]>([]),
    [target, V] = useState("classic"),
    [dest, G] = useState(""),
    [name, N] = useState("导入设计"),
    [sync, S] = useState(true),
    [over, O] = useState(0),
    [saving, lock] = useState(false);
  const job = useRef<AbortController | null>(null),
    source = useRef<HTMLDivElement>(null),
    paper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void Promise.all([all(), db.designs.toArray()])
      .then(([ps, ds]) => {
        H(
          ps.flatMap((x) => {
            try {
              return [migrate(x)];
            } catch {
              return [];
            }
          }),
        );
        U(ds.filter((x) => personal.safeParse(x).success));
      })
      .catch(() => E("无法读取本地库"));
    return () => job.current?.abort();
  }, []);
  const full = mode === "完整简历",
    only = mode === "仅模板";
  const row = useMemo(() => {
    if (!p || !data) return null;
    const result = projectStyle(p, name.trim() || "导入设计");
    result.origin = data.ir.format;
    return result;
  }, [p, name, data]);
  let shown = p;
  const example = useMemo(
    () => (only && row ? sample(row) : null),
    [only, row],
  );
  if (example) shown = example;
  if (p && data && !full && !only) {
    shown = structuredClone(p);
    shown.templates = [];
    shown.maps = [];
    install(
      shown,
      catalog.find((x) => x.template.id === target)?.template ??
        users.find((x) => x.id === target)!.template,
    );
  }
  useEffect(() => {
    const node = paper.current?.querySelector<HTMLElement>(".paper");
    if (!node) return;
    return watch([node], () => O(excess(node)));
  }, [shown]);
  function reset() {
    job.current?.abort();
    job.current = null;
    B("");
    D(undefined);
    F(undefined);
    photoDialog();
    T("结构");
    draft(null);
    E("");
    P(0);
  }
  async function read(f: File) {
    if (saving) return;
    reset();
    F(f);
    B("检查文件");
    const c = new AbortController();
    job.current = c;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function arm(loading: boolean) {
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          c.abort();
          if (job.current === c) {
            B("");
            E(
              loading
                ? "识别资源加载超时，请检查网络后重试"
                : "本地处理超过 30 秒，请精简文件后重试",
            );
          }
        },
        loading ? 45000 : limits.timeout,
      );
    }
    arm(false);
    let loading = false;
    record("import");
    const started = performance.now(),
      stages: { stage: string; ms: number }[] = [];
    try {
      const kind = /[.]pdf$/i.test(f.name)
        ? 5
        : /[.]docx$/i.test(f.name)
          ? 4
          : 0;
      if (kind) {
        if (
          manual(kind) &&
          !confirm("加载并使用对应阅读器？文件仅在本机处理。")
        ) {
          reset();
          return;
        }
        B("加载识别组件 · " + (kind === 5 ? "PDF" : "Word"));
        arm(true);
        loading = true;
        try {
          await ready(kind);
        } catch {
          throw Error("资源不可用");
        }
        if (c.signal.aborted) return;
        arm(false);
        loading = false;
      }
      const d = await parseFile(f, c.signal, (s) => {
        if (c.signal.aborted) return;
        stages.push({ stage: s, ms: performance.now() - started });
        const next = s.startsWith("加载");
        if (next !== loading) arm((loading = next));
        B(s);
      });
      if (!c.signal.aborted) {
        stages.push({ stage: "完成", ms: performance.now() - started });
        performance.clearMeasures("import-stages");
        performance.measure("import-stages", {
          start: started,
          detail: stages,
        });
        draft(d.p);
        D(d);
      }
    } catch (err) {
      if (!c.signal.aborted)
        E(
          loading
            ? "识别资源加载失败，请检查网络后重试"
            : err instanceof Error && err.message.length < 100
              ? err.message
              : "文档结构异常或超出支持范围，请另存后重试",
        );
    } finally {
      clearTimeout(timer);
      if (job.current === c) B("");
    }
  }
  async function save() {
    if (!shown || !row || saving) return;
    lock(true);
    try {
      let next: Project | null = null;
      await db.transaction("rw", db.designs, db.files, async () => {
        if (only || (full && both)) await db.designs.add(personal.parse(row));
        if (only && !dest) return;
        let q = structuredClone(shown);
        if (only) {
          q =
            dest === "blank"
              ? create("academic", true)
              : migrate(await db.files.get(dest));
          install(q, row.template);
        } else if (!full) {
          delete q.diagnostics;
        }
        next = await insert(q, !!(only && dest !== "blank"));
      });
      if (only)
        alert(
          "模板样式已提取成功。当前模板不会保留原简历的个人内容，你可以使用它创建新的简历。",
        );
      open(next);
      close();
    } catch {
      E("保存失败，请检查本地空间或重新选择目标简历。");
      lock(false);
    }
  }
  const choose = (
    <label className="btn">
      {file ? "重新选择" : "选择文件"}
      <input
        hidden
        aria-label="选择导入文件"
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) read(f);
        }}
      />
    </label>
  );
  const modes = (
    <select
      aria-label="导入方式"
      value={mode}
      onChange={(e) => M(e.target.value)}
    >
      {["完整简历", "仅模板", "仅内容"].map((m) => (
        <option key={m}>{m}</option>
      ))}
    </select>
  );
  function follow(a: HTMLDivElement, b: HTMLDivElement | null) {
    if (sync && b && a.matches(":hover"))
      b.scrollTop =
        (a.scrollTop / Math.max(1, a.scrollHeight - a.clientHeight)) *
        (b.scrollHeight - b.clientHeight);
  }
  return (
    <div
      className="review"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!saving && e.dataTransfer.files[0]) read(e.dataTransfer.files[0]);
      }}
    >
      <Crop />
      <nav className="bar">
        <button
          disabled={saving}
          onClick={() => {
            reset();
            close();
          }}
        >
          ← 返回
        </button>
        <b>
          <img className="orbit" alt="" src="./brand/mark.svg" />
          星汐简历制作器 · 导入
        </b>
        {modes}
        {choose}
        <span className="truncate">{file?.name}</span>
        {data && (
          <>
            {data.ir.format === "pdf"
              ? data.images.length + " 页"
              : "DOCX · 连续视图"}
            <button onClick={() => read(file!)}>重新识别</button>
            <button disabled={!past.length} onClick={() => history()}>
              撤销
            </button>
            <button disabled={!future.length} onClick={() => history(true)}>
              重做
            </button>
            <div className="grow" />
            <button className="primary" disabled={saving} onClick={save}>
              {only ? "保存独立模板" : "保存并编辑"}
            </button>
          </>
        )}
      </nav>
      {error && (
        <p className="warn" role="alert">
          <span>{error}</span>
          <Help />{" "}
          {file && !busy && <button onClick={() => read(file)}>重试</button>}
        </p>
      )}
      {!data || !shown || !p ? (
        <div className="drop">
          <h1>{busy || "拖入 Word 或 PDF 简历"}</h1>
          {busy ? (
            <>
              <p>
                首次使用需要加载识别资源，耗时取决于网络状况。简历文件在本地处理，不会上传至服务器。
              </p>
              <button onClick={reset}>取消解析</button>
            </>
          ) : (
            <>
              <p>
                仅在本机处理 · DOCX 或文本 PDF · 单文件 10 MiB · PDF 最多 10 页
              </p>
              <p>
                Word 解压 64 MiB / 2000 项 / 150 倍 · 图片 1600 万像素 · 30
                秒超时
              </p>
              <p>
                完整简历 · 保留内容与设计，继续修改原稿。仅模板 ·
                只取样式，不导入个人履历。仅内容 · 提取原文，用已有模板重排。
              </p>
              {choose}
            </>
          )}
        </div>
      ) : (
        <>
          <div className="bar">
            {data.ir.format === "docx" ? (
              "Word 结构预览 · 分页与 Word 可能不同"
            ) : (
              <select
                aria-label="原件页码"
                value={page}
                onChange={(e) => P(+e.target.value)}
              >
                {data.images.map((_, i) => (
                  <option key={i} value={i}>
                    第 {i + 1} 页
                  </option>
                ))}
              </select>
            )}
            <label>
              同步滚动{" "}
              <input type="checkbox" checked={sync} onChange={() => S(!sync)} />
            </label>
            <input
              type="range"
              min=".3"
              max="1.4"
              step=".05"
              value={zoom}
              onChange={(e) => Z(+e.target.value)}
            />
            {Math.round(zoom * 100)}%
            <b>
              {only
                ? "虚构内容预览"
                : full
                  ? "自动重建 · 点击校对"
                  : "已有模板重排"}
            </b>
            {over > 0 && <span className="warn">超出页面，须调整后导出</span>}
            {full && (
              <label>
                <input
                  type="checkbox"
                  checked={both}
                  onChange={() => A(!both)}
                />{" "}
                同时保存模板
              </label>
            )}
            {(only || (full && both)) && (
              <input
                aria-label="独立模板名称"
                value={name}
                maxLength={60}
                onChange={(e) => N(e.target.value)}
              />
            )}
            {only ? (
              <>
                <select
                  aria-label="模板用途"
                  value={dest}
                  onChange={(e) => G(e.target.value)}
                >
                  <option value="">仅保存至个人库</option>
                  <option value="blank">同时创建空白简历</option>
                  {files.map((x) => (
                    <option key={x.doc.id} value={x.doc.id}>
                      应用到副本 · {x.doc.name}
                    </option>
                  ))}
                </select>
                <small role="status">
                  {!dest
                    ? "只保存设计，不导入个人内容。需要保留原文时，请选择完整简历。"
                    : dest === "blank"
                      ? "将新建空白简历，需自行填写。原文档内容不会带入。"
                      : "将设计应用到所选简历的副本，保留这份简历的内容，原简历不变。"}
                </small>
              </>
            ) : (
              !full && (
                <select
                  aria-label="目标模板"
                  value={target}
                  onChange={(e) => V(e.target.value)}
                >
                  {catalog.map((x) => (
                    <option key={x.template.id} value={x.template.id}>
                      {x.label}
                    </option>
                  ))}
                  {users.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              )
            )}
          </div>
          <div className="tabs3">
            {["原始文档", "重建初稿", "校对操作"].map((x, i) => (
              <button
                key={x}
                aria-pressed={tab === i}
                onClick={() => setTab(i)}
              >
                {x}
              </button>
            ))}
            <button onClick={() => Z(Math.min(1, (innerWidth - 32) / 794))}>
              适宽
            </button>
          </div>
          <div
            className="compare"
            data-tab={tab}
            data-fonts={JSON.stringify(p.diagnostics?.fonts)}
            data-time={JSON.stringify(data.timing)}
            data-unassigned={data.model.analysis.unassigned.length}
            data-count={data.ir.elements.length}
          >
            <div
              ref={source}
              onScroll={(e) => follow(e.currentTarget, paper.current)}
            >
              <div style={{ zoom }}>
                <Original d={data} page={page} />
              </div>
            </div>
            <div
              ref={paper}
              onScroll={(e) => follow(e.currentTarget, source.current)}
            >
              <div style={{ zoom }}>
                <Sheet p={shown} live={full} />
                {!full && <PhotoEditor p={p} />}
              </div>
            </div>
            <div className="checks">
              <div>
                {["结构", "模块", "样式"].map((x) => (
                  <button
                    key={x}
                    className={panel === x ? "primary" : ""}
                    onClick={() => T(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {only && <p>切回完整简历可校对原始结构，模板不带入个人内容。</p>}
              {!full && !only && <p>仅预览内容套版，保存后可直接编辑。</p>}
              {panel === "结构" ? (
                <Correction p={p} data={data} />
              ) : panel === "模块" ? (
                <Sections p={p} />
              ) : (
                <Settings p={p} review />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
