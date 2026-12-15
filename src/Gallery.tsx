import { Fit, Poster, watch } from "./Fit";
import { Help } from "./Help";
import { ImportButton } from "./import/Start";
import { useState, useEffect, useRef } from "react";
import { launchTemplate } from "./Resources";
import { createPortal } from "react-dom";
import { catalog, create } from "./core/catalog";
import { current, uid, type Project } from "./core/model";
import {
  projectStyle,
  personal,
  sample,
  install,
  type Personal,
} from "./core/library";
import { db, backup, restoreDesign } from "./storage";
import { edit } from "./store";
import { Sheet, excess } from "./Sheet";
type Props = { project?: Project; enter?: (p: Project) => void };
export function SampleNote() {
  return (
    <div className="sampleNote">
      部分简历样例采用游戏角色姓名及世界观元素，履历均为虚构，仅供模板展示与简历写作参考。若有
      OOC，敬请谅解。
    </div>
  );
}
export function Gallery(props: Props) {
  const [mode, set] = useState("");
  return (
    <>
      <button className="btn" onClick={() => set("browse")}>
        模板库
      </button>
      {props.project && <button onClick={() => set("save")}>另存为模板</button>}
      {mode &&
        createPortal(
          <Modal {...props} save={mode === "save"} close={() => set("")} />,
          document.body,
        )}
    </>
  );
}
function Preview({ p }: { p: Project }) {
  const ref = useRef<HTMLDivElement>(null),
    [over, set] = useState(0);
  useEffect(() => {
    const el = ref.current!.querySelector<HTMLElement>(".paper")!;
    return watch([el], () => set(excess(el)));
  }, [p]);
  return (
    <div ref={ref} className="proof">
      {over > 0 && <p className="warn">超出 A4 约 {over} mm，应用后需调整</p>}
      <Fit full>
        <Sheet p={p} />
      </Fit>
    </div>
  );
}
const built = catalog.flatMap((r) => {
  try {
    return [
      {
        name: r.label,
        description: r.description,
        p: create(r.template.id),
        user: undefined as Personal | undefined,
      },
    ];
  } catch {
    return [];
  }
});
type Card = (typeof built)[number];
function Modal({
  project,
  enter,
  save,
  close,
}: Props & { save: boolean; close: () => void }) {
  const [users, set] = useState<Personal[]>([]),
    [mine, tab] = useState(save),
    [card, view] = useState<Card>(),
    [draft, form] = useState<Personal | undefined>(() =>
      save ? projectStyle(project!, "我的设计") : undefined,
    ),
    [lang, L] = useState(""),
    [cols, C] = useState(""),
    [query, Q] = useState(""),
    [error, E] = useState("");
  async function load() {
    const list = await db.designs.toArray();
    set(
      list
        .flatMap((x) => {
          const a = personal.safeParse(x);
          if (!a.success) {
            E("已隔离损坏模板，请从备份恢复");
            return [];
          }
          return [a.data];
        })
        .sort((a, b) => b.updated - a.updated),
    );
  }
  useEffect(() => {
    void load().catch(() => E("模板库读取失败"));
  }, []);
  function run(fn: () => Promise<void>) {
    E("");
    fn().catch(() =>
      E("模板保存或读取失败。请检查版本冲突、名称、文件及空间，刷新后重试。"),
    );
  }
  async function write(d: Personal, remove = false) {
    await db.transaction("rw", db.designs, async () => {
      const old = await db.designs.get(d.id);
      if ((old?.template.rev ?? 0) !== d.template.rev - 1) throw Error();
      if (remove) await db.designs.delete(d.id);
      else await db.designs.put(personal.parse({ ...d, updated: Date.now() }));
    });
    form(undefined);
    view(undefined);
    tab(true);
    Q("");
    C("");
    L("");
    await load();
  }
  const cards: Card[] = mine
    ? users.map((x) => ({ ...x, user: x, p: sample(x) }))
    : built;
  const shown = cards.filter(
    (x) =>
      (!lang || x.p.doc.locale === lang) &&
      (!cols || current(x.p).layout.dual === (cols === "双栏")) &&
      (x.name + x.description).includes(query),
  );
  function draftOf(x: Card) {
    return projectStyle(
      x.p,
      x.name.slice(0, 52) + " · 副本",
      x.description,
      undefined,
      x.user?.base ?? (current(x.p).id as Personal["base"]),
    );
  }
  function proof(x: Card) {
    if (!project) return x.p;
    const q = structuredClone(project);
    install(q, current(x.p));
    return q;
  }
  return (
    <div className="veil">
      <div className="gallery" role="dialog" aria-label="模板库">
        <div className="gbar">
          <b>
            <img className="orbit" alt="" src="./brand/mark.svg" />
            星汐简历制作器　/　
            {draft ? "模板设计" : card ? card.name : "模板库"}
          </b>
          <div className="grow" />
          {(draft || card) && (
            <button
              onClick={() => {
                form(undefined);
                view(undefined);
              }}
            >
              返回模板库
            </button>
          )}
          <button className="btn" onClick={close}>
            关闭
          </button>
        </div>
        {built.length !== catalog.length && (
          <p className="warn">
            部分模板数据异常，已暂停使用。
            <Help />
          </p>
        )}
        {error && (
          <p className="warn">
            {error}
            <Help />
          </p>
        )}
        {draft ? (
          <div className="proofBox">
            <Preview p={sample(draft)} />
            <aside className="settings">
              <h3>
                {draft.template.rev === 1 ? "另存为个人模板" : "编辑个人模板"}
              </h3>
              <p className="note">
                仅保留版式。预览使用虚构内容，名称和简介请勿填写个人资料。
              </p>
              <input
                aria-label="模板名称"
                value={draft.name}
                maxLength={60}
                onChange={(e) => form({ ...draft, name: e.target.value })}
              />
              <textarea
                aria-label="模板简介"
                placeholder="模板简介"
                maxLength={180}
                value={draft.description}
                onChange={(e) =>
                  form({ ...draft, description: e.target.value })
                }
              />
              <label>
                主题色
                <input
                  type="color"
                  value={draft.template.style.accent}
                  onChange={(e) => {
                    const x = structuredClone(draft);
                    x.template.style.accent = e.target.value;
                    form(x);
                  }}
                />
              </label>
              <label>
                双栏
                <input
                  type="checkbox"
                  checked={draft.template.layout.dual}
                  onChange={() => {
                    const x = structuredClone(draft);
                    x.template.layout.dual = !x.template.layout.dual;
                    form(x);
                  }}
                />
              </label>
              {(["size", "heading", "space", "line"] as const).map((k, i) => (
                <label key={k}>
                  {["正文", "标题", "模块间隔", "行高"][i]}
                  <input
                    type="range"
                    min={[8, 9, 0, 1.15][i]}
                    max={[20, 32, 40, 2.5][i]}
                    step={i === 3 ? 0.05 : 0.5}
                    value={draft.template.style[k]}
                    onChange={(e) => {
                      const x = structuredClone(draft);
                      x.template.style[k] = +e.target.value;
                      form(x);
                    }}
                  />
                </label>
              ))}
              <button
                className="primary"
                disabled={!draft.name.trim()}
                onClick={() => run(() => write(draft))}
              >
                保存模板
              </button>
            </aside>
          </div>
        ) : card ? (
          <div className="proofBox">
            <Preview p={proof(card)} />
            <aside>
              <h3>{card.name}</h3>
              <p>{card.description}</p>
              <p className="note">
                {project
                  ? "预览使用当前内容。确认后替换目标模板的本地样式与归栏，可撤销。"
                  : "创建后可直接编辑示例内容。"}
              </p>
              <button
                className="primary"
                onClick={() =>
                  run(async () => {
                    if (project) edit((q) => install(q, current(card.p)));
                    else await launchTemplate(() => card.p, enter!);
                    close();
                  })
                }
              >
                {project ? "应用模板" : "使用模板"}
              </button>
              <button onClick={() => form(draftOf(card))}>
                复制为个人模板
              </button>
            </aside>
          </div>
        ) : (
          <>
            <div className="filters">
              {enter && <ImportButton close={close} />}
              <button
                className={!mine ? "primary" : "btn"}
                onClick={() => tab(false)}
              >
                精选模板
              </button>
              <button
                className={mine ? "primary" : "btn"}
                onClick={() => tab(true)}
              >
                个人模板
              </button>
              <input
                placeholder="名称或场景"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              <select
                aria-label="语言筛选"
                value={lang}
                onChange={(e) => L(e.target.value)}
              >
                <option value="">全部语言</option>
                <option value="zh">中文</option>
                <option value="en">英文</option>
              </select>
              <select
                aria-label="栏型筛选"
                value={cols}
                onChange={(e) => C(e.target.value)}
              >
                <option value="">全部布局</option>
                <option>单栏</option>
                <option>双栏</option>
              </select>
              <button
                onClick={() => {
                  const d = projectStyle(create(), "空白设计");
                  Object.assign(d.template.style, {
                    decoration: "plain",
                    rule: false,
                    accent: "#222222",
                  });
                  form(d);
                }}
              >
                ＋ 空白模板
              </button>
              <label className="btn">
                恢复模板
                <input
                  type="file"
                  hidden
                  accept=".json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      run(async () => {
                        const d = await restoreDesign(f);
                        await db.transaction("rw", db.designs, async () => {
                          if (await db.designs.get(d.id)) {
                            d.id = d.template.id = uid();
                            d.name = d.name.slice(0, 50) + " · 恢复副本";
                          }
                          await db.designs.add(d);
                        });
                        tab(true);
                        await load();
                      });
                  }}
                />
              </label>
            </div>
            {!shown.length && (
              <p className="note">
                暂无匹配结果。可从精选模板复制，或在工作台另存样式。
              </p>
            )}
            <div className="tiles">
              {shown.map((x) => {
                const u = x.user,
                  t = current(x.p);
                return (
                  <div key={t.id} className="tile">
                    <button className="full" onClick={() => view(x)}>
                      {u ? (
                        <Fit>
                          <Sheet p={x.p} />
                        </Fit>
                      ) : (
                        <Poster id={t.id} />
                      )}
                      <b>{x.name}</b>
                    </button>
                    <small>
                      {t.layout.dual ? "双栏" : "单栏"} ·{" "}
                      {x.p.doc.locale === "zh" ? "中文" : "English"} · v{t.rev}{" "}
                      {u?.origin === "docx"
                        ? "Word 导入"
                        : u?.origin === "pdf"
                          ? "PDF 导入"
                          : u?.origin === "imported"
                            ? "重建"
                            : ""}
                    </small>
                    <p>{x.description}</p>
                    <button onClick={() => form(draftOf(x))}>复制</button>
                    {u && (
                      <>
                        <button
                          onClick={() =>
                            form({ ...u, template: { ...t, rev: t.rev + 1 } })
                          }
                        >
                          编辑
                        </button>
                        <button onClick={() => run(() => backup(u))}>
                          备份
                        </button>
                        <button
                          onClick={() => {
                            if (confirm("删除此模板？已有简历保留独立快照。"))
                              run(() =>
                                write(
                                  { ...u, template: { ...t, rev: t.rev + 1 } },
                                  true,
                                ),
                              );
                          }}
                        >
                          删除
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <SampleNote />
          </>
        )}
      </div>
    </div>
  );
}
