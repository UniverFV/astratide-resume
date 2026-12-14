import { photoDialog } from "../Photos";
import { useState } from "react";
import { edit, select, useFile } from "../store";
import { entry, section } from "../core/catalog";
import {
  labels,
  remove,
  track,
  bind,
  type Project,
  type ResumeEntry,
  type Kind,
} from "../core/model";
import { clean } from "../safety";
import { html, type Parsed } from "./engine";
function plain(e: ResumeEntry) {
  return e.fields
    .map((f) => {
      if (f.role !== "rich") return f.value;
      const box = document.createElement("div");
      box.innerHTML = clean(f.value);
      return box.textContent;
    })
    .filter(Boolean)
    .join(" ");
}
export function Correction({ p, data }: { p: Project; data: Parsed }) {
  const id = useFile((x) => x.selected),
    ss = p.doc.sections,
    i = Math.max(
      0,
      ss.findIndex((s) => s.id === id),
    ),
    a = ss[i];
  const [index, I] = useState(0),
    j = Math.min(index, (a?.items.length ?? 0) - 1),
    item = a?.items[j],
    hasDate = item?.fields.some((f) => f.role === "date");
  function change(action: string, fn: (q: Project) => void) {
    edit((q) => {
      fn(q);
      q.diagnostics?.corrections.push(action);
    });
  }
  function split(title: boolean) {
    const next = section("custom", "新模块");
    change(title ? "提升标题" : "拆分", (q) => {
      const s = q.doc.sections[i];
      next.items = s.items.splice(j);
      if (title) next.title = plain(next.items.shift()!);
      q.doc.sections.splice(i + 1, 0, next);
      bind(q, next.id, { track: track(q, s) });
      // Only discard the parser-created placeholder, never a source heading.
      if (
        title &&
        !s.items.length &&
        s.id === data.unclassifiedId &&
        s.title === "待归类内容"
      )
        remove(q, s.id);
    });
    select(next.id);
    I(0);
  }
  return (
    <div className="correct">
      <h3>结构校对</h3>
      <p>点击纸面模块，再选择需要修正的条目。</p>
      <button
        onClick={() => {
          const s = section("custom", "新模块");
          change("新增", (q) => q.doc.sections.push(s));
          select(s.id);
        }}
      >
        ＋ 新增模块
      </button>
      {a && (
        <>
          <select
            aria-label="校对模块"
            value={a.id}
            onChange={(e) => {
              select(e.target.value);
              I(0);
            }}
          >
            {ss.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <select
            aria-label="模块类型"
            value={a.kind}
            onChange={(e) =>
              change(
                "类型",
                (q) => (q.doc.sections[i].kind = e.target.value as Kind),
              )
            }
          >
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="选中段落"
            value={j}
            onChange={(e) => I(+e.target.value)}
          >
            {a.items.map((b, k) => (
              <option key={b.id} value={k}>
                {k + 1} · {plain(b).slice(0, 40)}
              </option>
            ))}
          </select>
          {item && (
            <>
              <button onClick={() => split(true)}>设为模块标题</button>
              <button onClick={() => split(false)}>从此拆分</button>
              <button
                onClick={() =>
                  change("标题降级", (q) => {
                    const s = q.doc.sections[i];
                    s.items.unshift(entry("", "", "", html(s.title), true));
                    s.title = "待归类内容";
                  })
                }
              >
                标题转正文
              </button>
              <button
                onClick={() =>
                  change("日期", (q) => {
                    const b = q.doc.sections[i].items[j];
                    if (hasDate) {
                      const [date] = b.fields.splice(
                        b.fields.findIndex((x) => x.role === "date"),
                        1,
                      );
                      q.doc.sections[i].items.splice(
                        j + 1,
                        0,
                        entry("", "", "", html(date.value), true),
                      );
                    } else {
                      const v = prompt(
                        "输入对应日期。若与下一段相同，将把下一段绑定为日期。",
                        a.items[j + 1] ? plain(a.items[j + 1]) : "",
                      );
                      if (v) {
                        b.fields.push({ role: "date", value: v });
                        if (a.items[j + 1] && plain(a.items[j + 1]) === v)
                          q.doc.sections[i].items.splice(j + 1, 1);
                      }
                    }
                  })
                }
              >
                {hasDate ? "解绑日期" : "关联日期"}
              </button>
              <button
                disabled={!j}
                onClick={() =>
                  change("合入经历", (q) => {
                    const list = q.doc.sections[i].items,
                      prev = list[j - 1];
                    let field = prev.fields.find((x) => x.role === "rich");
                    if (!field) {
                      field = { role: "rich", value: "" };
                      prev.fields.push(field);
                    }
                    field.value += item.fields
                      .map((f) => (f.role === "rich" ? f.value : html(f.value)))
                      .join("");
                    list.splice(j, 1);
                  })
                }
              >
                并入上条经历
              </button>
              <select
                value=""
                aria-label="移动正文"
                onChange={(e) => {
                  const to = e.target.value;
                  change("移动", (q) =>
                    q.doc.sections
                      .find((x) => x.id === to)!
                      .items.push(q.doc.sections[i].items.splice(j, 1)[0]),
                  );
                  I(0);
                }}
              >
                <option disabled value="">
                  移到其他模块…
                </option>
                {ss
                  .filter((x) => x !== a)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
              </select>
            </>
          )}
          <button
            disabled={!i}
            onClick={() => {
              change("合并", (q) => {
                q.doc.sections[i - 1].items.push(
                  entry("", "", "", html(a.title), true),
                  ...q.doc.sections[i].items,
                );
                remove(q, a.id);
              });
              select(ss[i - 1].id);
            }}
          >
            与上一个模块合并
          </button>
        </>
      )}
      <details open>
        <summary>需复核 · {p.diagnostics?.uncertain.length} 处候选</summary>
        {p.diagnostics?.warnings.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
        <p>请检查分栏、日期与标题。缺失字体由本机字体替代，可能改变换行。</p>
        {p.diagnostics?.uncertain.map((t, k) => (
          <button
            key={k}
            onClick={() => {
              const node = [
                ...document.querySelectorAll<HTMLElement>(
                  ".review .paper section,.review .paper header",
                ),
              ].find((n) => n.innerText.includes(t.slice(0, 8)));
              node?.scrollIntoView({ block: "center" });
              if (node?.dataset.section) select(node.dataset.section);
            }}
          >
            {t.slice(0, 30)}
          </button>
        ))}
      </details>
      <details>
        <summary>原始片段 · 补回遗漏</summary>
        {data.ir.elements.map((x, k) =>
          x.text ? (
            <button
              key={k}
              onClick={() =>
                change("补回", (q) => {
                  if (!q.doc.sections.length)
                    q.doc.sections.push(section("custom", "补充"));
                  q.doc.sections[i].items.push(
                    entry("", "", "", html(x.text!), true),
                  );
                })
              }
            >
              ＋ {x.text.slice(0, 35)}
            </button>
          ) : null,
        )}
      </details>
      {Object.keys(p.assets).map((k) => (
        <button key={k} onClick={() => photoDialog(k)}>
          <img width="38" src={p.assets[k]} />
          图片校对
        </button>
      ))}
      <details>
        <summary>字体与替代</summary>
        {p.diagnostics?.fonts.map((f) => (
          <p key={f}>{f}</p>
        ))}
      </details>
      <details>
        <summary>未归类元素及来源</summary>
        <p>线条与色块可通过样式面板补充</p>
        {data.ir.elements
          .filter((e) => data.model.analysis.unassigned.includes(e.id))
          .map((e) => (
            <p key={e.id}>
              {e.type} · {e.source} {e.text}
            </p>
          ))}
      </details>
      <details>
        <summary>高级 · 自动分段依据</summary>
        <pre className="evidence">
          {JSON.stringify({
            rows: data.model.analysis.rows.map((r: any) => ({
              text: r.text,
              refs: r.refs,
            })),
            sections: data.model.analysis.sections.map(
              ({ id, start, end, title, track, kind }: any) => ({
                id,
                start,
                end,
                title,
                track,
                kind,
              }),
            ),
            columns: data.model.template.columns,
          })}
        </pre>
      </details>
    </div>
  );
}
