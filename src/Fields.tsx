import { useLayoutEffect, useState } from "react";

import { create } from "zustand";
import {
  current,
  uid,
  type ResumeField as Field,
  type ResumeEntry as Entry,
  type Project,
} from "./core/model";
import { edit, select, useFile } from "./store";
import { format } from "./format";
import { Plain, Rich, activate } from "./Rich";
import { clean } from "./safety";
import {
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Scissors,
  GripVertical,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

const hint = {
  title: "单位或项目名称",
  place: "地点 / 职务",
  date: "日期",
  rich: "正文",
};
const key = (f: Field) => f.fid ?? f.role;
const token = (b: Entry, f: Field) => b.id + ":" + key(f);
const pick = create(() => ""),
  choose = (id: string) => pick.setState(id);
export function summary(f?: Field) {
  if (!f) return "";
  if (f.role !== "rich") return f.value;
  const t = document.createElement("template");
  t.innerHTML = clean(f.value);
  return t.content.textContent?.trim() ?? "";
}
function change(
  id: string,
  fn: (b: Entry, f: Field, i: number) => void,
  group = "",
) {
  edit((q) => {
    const [eid, fid] = id.split(":");
    const b = q.doc.sections.flatMap((s) => s.items).find((e) => e.id === eid);
    if (!b) return;
    const i = b.fields.findIndex((f) => key(f) === fid);
    if (i >= 0) fn(b, b.fields[i], i);
  }, group);
}
function splitBody(id: string) {
  const selection = window.getSelection();
  const editor = document.querySelector('[data-field="' + id + '"] .tiptap');
  if (
    !editor ||
    !selection?.rangeCount ||
    !editor.contains(selection.anchorNode)
  )
    return alert("先点击正文中的拆分位置");
  const cursor = selection.getRangeAt(0);
  const halves = [true, false].map((before) => {
    const r = document.createRange();
    r.selectNodeContents(editor);
    if (before) r.setEnd(cursor.startContainer, cursor.startOffset);
    else r.setStart(cursor.startContainer, cursor.startOffset);
    const box = document.createElement("div");
    box.append(r.cloneContents());
    box.querySelectorAll(".staticGap").forEach((el) => el.remove());
    return box.textContent.trim() ? clean(box.innerHTML) : "";
  });
  if (halves.includes("")) return alert("请将光标放在正文中间");
  change(id, (b, f, i) => {
    f.value = halves[0];
    b.fields.splice(i + 1, 0, {
      ...f,
      value: halves[1],
      fid: uid(),
      slot: "full",
    });
  });
}
function action(id: string, type: string) {
  change(id, (b, f, i) => {
    if (type === "删除") b.fields.splice(i, 1);
    if (type === "隐藏") f.hidden = !f.hidden;
    if (type === "复制")
      b.fields.splice(i + 1, 0, { ...f, fid: uid(), slot: "full" });
    if (type === "上移" || type === "下移") {
      const n = i + (type === "上移" ? -1 : 1);
      if (b.fields[n]) {
        b.fields.splice(n, 0, b.fields.splice(i, 1)[0]);
        f.slot = "full";
      }
    }
  });
}
function buttons(id: string, f: Field) {
  return (
    <>
      {[
        ["复制", Copy],
        ["隐藏", f.hidden ? EyeOff : Eye],
        ["删除", Trash2],
      ].map(([name, Icon]) => (
        <button
          type="button"
          key={String(name)}
          title={(name === "隐藏" && f.hidden ? "显示" : name) + "字段"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => action(id, String(name))}
        >
          <Icon size={14} />
        </button>
      ))}
    </>
  );
}
function locate(id: string, focus = true) {
  choose(id);
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[data-field="' + id + '"]');
    el?.scrollIntoView({ block: "center" });
    if (focus)
      el?.querySelector<HTMLElement>("[contenteditable]")?.focus({
        preventScroll: true,
      });
  });
}
export function Tree({ b }: { b: Entry }) {
  const active = pick(),
    [expanded, E] = useState(false),
    [role, R] = useState<Field["role"]>("date");
  const name =
    summary(b.fields.find((f) => f.role === "title")) ||
    b.fields.map(summary).find(Boolean) ||
    "空条目";
  useLayoutEffect(() => {
    if (active.startsWith(b.id + ":")) {
      E(true);
      requestAnimationFrame(() =>
        document
          .querySelector(".fieldTree .chosenField")
          ?.scrollIntoView({ block: "nearest" }),
      );
    }
  }, [active, b.id]);
  return (
    <div className="fieldTree">
      <button
        className="entryName"
        title={name}
        onClick={() => {
          E(!expanded);
          if (!expanded)
            document
              .querySelector('[data-entry="' + b.id + '"]')
              ?.scrollIntoView({ block: "center" });
        }}
      >
        {expanded ? "▾ " : "▸ "}
        {name.slice(0, 22)}
      </button>
      {expanded && (
        <div>
          {b.fields.map((f) => {
            const id = token(b, f),
              title = f.label || hint[f.role];
            return (
              <div key={id} className={id === active ? "chosenField" : ""}>
                <button
                  className="fieldName"
                  title={title}
                  onClick={() => locate(id, innerWidth >= 1200)}
                >
                  {f.hidden ? "隐藏 · " : ""}
                  {title} · {summary(f).slice(0, 20) || "空"}
                </button>
                {id === active && (
                  <>
                    {f.role !== "rich" && (
                      <input
                        onFocus={(ev) => {
                          ev.currentTarget.dataset.mobileField = id;
                          ev.currentTarget.dataset.mobileSection = document
                            .querySelector<HTMLElement>(
                              '[data-entry="' + b.id + '"]',
                            )
                            ?.closest<HTMLElement>("[data-section]")
                            ?.dataset.section;
                          activate(ev.currentTarget);
                        }}
                        aria-label="字段内容"
                        placeholder={title}
                        value={f.value}
                        onChange={(e) =>
                          change(id, (_, a) => (a.value = e.target.value), id)
                        }
                      />
                    )}
                    {f.role === "rich" && innerWidth < 1200 && (
                      <div
                        className="mobileBody"
                        data-mobile-section={
                          document
                            .querySelector<HTMLElement>(
                              '[data-entry="' + b.id + '"]',
                            )
                            ?.closest<HTMLElement>("[data-section]")?.dataset
                            .section
                        }
                        data-mobile-field={id}
                      >
                        <Rich
                          value={f.value}
                          change={(v) =>
                            change(id, (_, a) => (a.value = v), id)
                          }
                        />
                      </div>
                    )}
                    <div className="fieldActions">
                      <button
                        title="字段上移"
                        onClick={() => action(id, "上移")}
                      >
                        <ChevronUp />
                      </button>
                      <button
                        title="字段下移"
                        onClick={() => action(id, "下移")}
                      >
                        <ChevronDown />
                      </button>
                      {buttons(id, f)}
                    </div>
                  </>
                )}
              </div>
            );
          })}
          <select
            aria-label="字段类型"
            value={role}
            onChange={(e) => R(e.target.value as Field["role"])}
          >
            <option value="date">日期</option>
            <option value="title">标题</option>
            <option value="place">自定义文本</option>
            <option value="rich">正文块</option>
          </select>
          <button
            onClick={() => {
              const label =
                role === "place"
                  ? prompt("字段名称", "专业")?.slice(0, 60)
                  : undefined;
              if (role === "place" && !label) return;
              const f = {
                role,
                fid: uid(),
                label,
                value: role === "rich" ? "<p></p>" : "",
              };
              edit((q) => {
                const list = q.doc.sections
                  .flatMap((s) => s.items)
                  .find((e) => e.id === b.id)!.fields;
                list.splice(
                  role === "date" && list[0]?.role === "title"
                    ? 1
                    : list.length,
                  0,
                  f,
                );
              });
              locate(token(b, f));
            }}
          >
            ＋ 字段
          </button>
          <button
            onClick={() =>
              edit(
                (q) =>
                  (q.doc.sections
                    .flatMap((s) => s.items)
                    .find((e) => e.id === b.id)!.breakBefore = !b.breakBefore),
              )
            }
          >
            {b.breakBefore ? "取消条目前分页" : "条目前分页"}
          </button>
        </div>
      )}
    </div>
  );
}
export function Inspector({ p }: { p: Project }) {
  const id = pick(),
    s = useFile((x) => x.selected),
    f = p.doc.sections
      .find((x) => x.id === s)
      ?.items.flatMap((b) => b.fields.filter((f) => token(b, f) === id))[0];
  if (!f) return null;
  return (
    <div className="inspector">
      已选 · {f.label || hint[f.role]}
      <label>
        槽位
        <select
          aria-label="字段槽位"
          value={f.slot ?? ""}
          onChange={(e) =>
            change(
              id,
              (_, x) =>
                (x.slot = (e.target.value as Field["slot"]) || undefined),
            )
          }
        >
          {["", "start", "middle", "end", "full"].map((x, i) => (
            <option key={x} value={x}>
              {["自动", "同行左", "同行中", "同行右", "独立一行"][i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        对齐
        <select
          aria-label="字段对齐"
          value={f.align ?? ""}
          onChange={(e) =>
            change(
              id,
              (_, x) =>
                (x.align = (e.target.value as Field["align"]) || undefined),
            )
          }
        >
          {["", "left", "center", "right"].map((x, i) => (
            <option key={x} value={x}>
              {["自动", "左", "中", "右"][i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        字段字号
        <input
          type="range"
          min="8"
          max="30"
          value={f.size ?? current(p).style.size}
          onChange={(e) =>
            change(id, (_, x) => (x.size = +e.target.value), "fieldSize")
          }
        />
        <button onClick={() => change(id, (_, x) => delete x.size)}>
          继承
        </button>
      </label>
    </div>
  );
}
type Slot = NonNullable<Field["slot"]>;
function slot(f: Field): Slot {
  return (
    f.slot ??
    (f.role === "title" ? "start" : f.role === "date" ? "end" : "full")
  );
}
function Drag({ id }: { id: string }) {
  return (
    <button
      title="移动字段"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const source = document.querySelector<HTMLElement>(
            '[data-field="' + id + '"]',
          )!,
          entry = source.closest("article")!;
        const tip = document.createElement("div");
        tip.className = "snapTip";
        document.body.append(tip);
        entry.classList.add("dropping");
        let target = "",
          mode = "";
        function drag(m: PointerEvent) {
          const box = entry.getBoundingClientRect();
          const cells = [
            ...entry.querySelectorAll<HTMLElement>("[data-field]"),
          ];
          cells.forEach((n) => delete n.dataset.drop);
          mode = "";
          target = "";
          if (
            m.clientX >= box.left - 5 &&
            m.clientX <= box.right + 5 &&
            m.clientY >= box.top - 6 &&
            m.clientY <= box.bottom + 6
          ) {
            const dest = cells.sort((a, b) => {
              const dist = (n: HTMLElement) => {
                const r = n.getBoundingClientRect();
                return (
                  Math.abs(m.clientY - r.top - r.height / 2) +
                  Math.max(0, r.left - m.clientX, m.clientX - r.right)
                );
              };
              return dist(a) - dist(b);
            })[0];
            const r = dest.getBoundingClientRect(),
              y = (m.clientY - r.top) / r.height,
              x = (m.clientX - box.left) / box.width;
            target = dest.dataset.field!;
            mode =
              y < 0.23
                ? "之前"
                : y > 0.77
                  ? "下一行"
                  : x < 0.37
                    ? "左侧"
                    : x > 0.63
                      ? "右侧"
                      : "居中";
            dest.dataset.drop = mode;
          }
          tip.textContent =
            source.innerText.slice(0, 16) + " · " + (mode || "松开取消");
          tip.style.left = m.clientX + 10 + "px";
          tip.style.top = m.clientY + 10 + "px";
        }
        function end(ev: PointerEvent) {
          window.removeEventListener("pointermove", drag);
          window.removeEventListener("pointerup", end);
          window.removeEventListener("pointercancel", end);
          tip.remove();
          entry.classList.remove("dropping");
          entry
            .querySelectorAll("[data-drop]")
            .forEach((n) => n.removeAttribute("data-drop"));
          if (!target || ev.type !== "pointerup") return;
          change(id, (b, f, i) => {
            const j = b.fields.findIndex((x) => token(b, x) === target);
            if (j < 0) return;
            const t = b.fields[j];
            if (target === id) {
              f.slot =
                mode === "左侧"
                  ? "start"
                  : mode === "右侧"
                    ? "end"
                    : mode === "居中"
                      ? "middle"
                      : "full";
              return;
            }
            b.fields.splice(i, 1);
            if (mode === "之前" || mode === "下一行") {
              f.slot = "full";
              b.fields.splice(
                b.fields.indexOf(t) + Number(mode === "下一行"),
                0,
                f,
              );
            } else {
              const left = mode === "左侧";
              t.slot = left ? "end" : "start";
              f.slot = left ? "start" : mode === "居中" ? "middle" : "end";
              b.fields.splice(b.fields.indexOf(t) + Number(!left), 0, f);
            }
          });
        }
        window.addEventListener("pointermove", drag);
        window.addEventListener("pointerup", end);
        window.addEventListener("pointercancel", end);
      }}
    >
      <GripVertical size={14} />
    </button>
  );
}
export function Item({
  b,
  live,
  inline,
  section,
}: {
  b: Entry;
  live: boolean;
  inline: boolean;
  section: string;
}) {
  const id = pick(),
    chosen = useFile((x) => x.selected);
  const rows: Field[][] = [];
  for (const f of b.fields) {
    if (f.hidden) continue;
    const last = rows.at(-1),
      where = slot(f);
    if (
      last &&
      where !== "full" &&
      where !== "start" &&
      slot(last[0]) !== "full" &&
      !last.some((x) => slot(x) === where)
    )
      last.push(f);
    else rows.push([f]);
  }
  return (
    <article data-entry={b.id} data-break={b.breakBefore || undefined}>
      {rows.map((row) => (
        <div
          className={"lineRow " + (inline ? "inlineDate" : "")}
          key={key(row[0])}
        >
          {row.map((f) => {
            const k = token(b, f),
              active = live && chosen === section && k === id;
            const update = (v: string, separate = false) =>
              change(k, (_, x) => (x.value = v), separate ? "" : k);
            const role = f.role,
              empty = role === "date" && !f.value.trim();
            return (
              <div
                key={key(f)}
                data-field={k}
                data-role={role}
                data-slot={slot(f)}
                className={
                  (active ? "selectedField " : "") + (empty ? "blankDate" : "")
                }
                onFocus={() => {
                  if (live) {
                    choose(k);
                    select(section);
                  }
                }}
                onClick={() => {
                  if (live) choose(k);
                }}
                style={{
                  ...format(f),
                  textAlign:
                    f.align ??
                    (slot(f) === "middle"
                      ? "center"
                      : slot(f) === "end" && !inline
                        ? "right"
                        : undefined),
                }}
              >
                {live ? (
                  role === "rich" ? (
                    <Rich value={f.value} change={update} />
                  ) : (
                    <Plain
                      hint={f.label || hint[role]}
                      value={f.value}
                      change={update}
                    />
                  )
                ) : role === "rich" ? (
                  <div dangerouslySetInnerHTML={{ __html: clean(f.value) }} />
                ) : (
                  <div>{f.value}</div>
                )}
                {active && (
                  <div className="floatActions">
                    <Drag id={id} />
                    {role === "rich" && (
                      <button
                        title="按光标拆分正文"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => splitBody(id)}
                      >
                        <Scissors size={14} />
                      </button>
                    )}
                    {buttons(id, f)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </article>
  );
}
