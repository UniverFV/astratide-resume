import { useRef, useState } from "react";
import { catalog, create, entry, section } from "./core/catalog";
import { labels, type Kind, type Project } from "./core/model";
import { insert } from "./storage";
import { Gallery } from "./Gallery";
import { edit } from "./store";
const extra: Record<string, Kind> = {
  实践经历: "internship",
  竞赛经历: "custom",
  研究方向: "custom",
  学术经历: "custom",
};
const options: Record<string, Kind> = {
  ...Object.fromEntries(Object.entries(labels).map(([k, v]) => [v, k as Kind])),
  ...extra,
};
const presets: Record<string, string[]> = {
  求职: ["教育背景", "工作经历", "项目经历", "专业技能"],
  实习: ["教育背景", "实践经历", "项目经历", "专业技能", "荣誉奖项"],
  保研: ["教育背景", "科研经历", "竞赛经历", "荣誉奖项", "专业技能"],
  学术: ["研究方向", "教育背景", "科研经历", "学术成果", "学术经历"],
  自定义: [],
};
export function Wizard({ enter }: { enter: (p: Project) => void }) {
  const ref = useRef<HTMLDialogElement>(null),
    [scene, S] = useState("求职"),
    [items, I] = useState(presets.求职),
    [theme, T] = useState("classic"),
    [busy, B] = useState(false);
  async function start() {
    if (busy) return;
    B(true);
    try {
      const p = create(theme, true);
      p.doc.sections = items.map((x) =>
        section(
          options[x],
          x,
          entry(
            "",
            "",
            "",
            "<p></p>",
            options[x] === "skill" || x === "研究方向",
          ),
        ),
      );
      enter(await insert(p));
    } catch {
      alert("无法创建，请检查存储权限后重试。");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <button className="primary" onClick={() => ref.current?.showModal()}>
        ＋ 引导式创建
      </button>
      <dialog ref={ref} className="panel3 wizard">
        <button
          className="btn"
          style={{ float: "right" }}
          onClick={() => ref.current?.close()}
        >
          关闭创建向导
        </button>
        <h2>从你的目标开始</h2>
        <p>先选用途，再调整模块。所有字段由你填写。</p>
        <div className="choices">
          {Object.keys(presets).map((x) => (
            <button
              className={scene === x ? "primary" : "btn"}
              key={x}
              onClick={() => {
                S(x);
                I(presets[x]);
              }}
            >
              {x}
            </button>
          ))}
        </div>
        <h3>个人信息</h3>
        {items.map((x, i) => (
          <div key={x} className="resourceRow">
            <b>{x}</b>
            <button
              disabled={!i}
              onClick={() => {
                const a = [...items];
                a.splice(i, 1);
                a.splice(i - 1, 0, x);
                I(a);
              }}
            >
              上移
            </button>
            <button onClick={() => I(items.filter((y) => y !== x))}>
              移除
            </button>
          </div>
        ))}
        <select
          aria-label="补充模块"
          value=""
          onChange={(e) => I([...items, e.target.value])}
        >
          <option value="" disabled>
            ＋ 添加其他模块
          </option>
          {Object.keys(options)
            .filter((x) => !items.includes(x))
            .map((x) => (
              <option key={x}>{x}</option>
            ))}
        </select>
        <label>
          基础风格{" "}
          <select value={theme} onChange={(e) => T(e.target.value)}>
            {catalog.map((x) => (
              <option key={x.template.id} value={x.template.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <button className="primary" disabled={busy} onClick={start}>
          创建简历
        </button>
      </dialog>
    </>
  );
}
export function Tips({ p }: { p: Project }) {
  const [hide, H] = useState(false);
  if (hide || (p.doc.profile.name && p.doc.sections.length)) return null;
  return (
    <div className="guide3">
      <span>点击姓名开始填写，未填模块可在「模块」中隐藏。</span>
      {!p.doc.sections.length && (
        <>
          <button
            onClick={() =>
              edit((q) => q.doc.sections.push(section("education")))
            }
          >
            ＋ 添加教育经历
          </button>
          <Gallery project={p} />
        </>
      )}
      <button onClick={() => H(true)}>关闭引导</button>
    </div>
  );
}
