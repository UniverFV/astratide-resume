import { ProfileTree } from "./Profile";
import { Tree } from "./Fields";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Eye,
  EyeOff,
  Plus,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  PenLine,
} from "lucide-react";
import {
  labels,
  remove,
  track,
  bind,
  current,
  uid,
  type Kind,
  type Project,
  type ResumeSection,
} from "./core/model";
import { section, entry } from "./core/catalog";
import { edit, select, useFile } from "./store";
function Row({ p, s, i }: { p: Project; s: ResumeSection; i: number }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: s.id });
  const active = useFile((x) => x.selected === s.id);
  function change(fn: (a: ResumeSection) => void) {
    edit((q) => fn(q.doc.sections[i]));
  }
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={"row " + (active ? "chosen" : "")}
    >
      <div className="flex items-center">
        <button
          className="drag"
          title="拖动排序"
          {...attributes}
          {...listeners}
        >
          <GripVertical />
        </button>
        <button
          className="grow truncate text-left"
          style={{ opacity: s.hidden ? 0.5 : 1 }}
          onClick={() => {
            select(active ? "" : s.id);
            document
              .querySelector('[data-section="' + s.id + '"]')
              ?.scrollIntoView({ block: "center", behavior: "smooth" });
          }}
        >
          {s.title || "未命名"}
        </button>
        <button
          title={s.hidden ? "显示" : "隐藏"}
          onClick={() => change((a) => (a.hidden = !a.hidden))}
        >
          {s.hidden ? <EyeOff /> : <Eye />}
        </button>
        <button title="模块操作" onClick={() => select(active ? "" : s.id)}>
          {active ? <ChevronDown /> : <ChevronRight />}
        </button>
      </div>
      {active && (
        <div className="detail">
          <div className="flex items-center justify-between">
            {current(p).layout.dual && (
              <select
                title="模块位置"
                value={track(p, s)}
                onChange={(e) =>
                  edit((q) =>
                    bind(q, s.id, {
                      track: e.target.value as "main" | "side" | "top",
                    }),
                  )
                }
              >
                <option value="main">主栏</option>
                <option value="side">侧栏</option>
                <option value="top">通栏</option>
              </select>
            )}
            <button
              title="重命名模块"
              onClick={() => {
                const v = prompt("模块名称", s.title);
                if (v) change((a) => (a.title = v));
              }}
            >
              <PenLine />
            </button>
            <button
              title="复制模块"
              onClick={() =>
                edit((q) => {
                  const a = structuredClone(s);
                  a.id = uid();
                  a.items.forEach((b) => (b.id = uid()));
                  q.doc.sections.splice(i + 1, 0, a);
                  for (const m of q.maps) {
                    const b = m.bindings.find((x) => x.sectionId === s.id);
                    if (b) m.bindings.push({ ...b, sectionId: a.id });
                  }
                })
              }
            >
              <Copy />
            </button>
            <button
              title="删除模块"
              onClick={() => {
                if (confirm("删除整个模块？可撤销。"))
                  edit((q) => remove(q, s.id));
              }}
            >
              <Trash2 />
            </button>
          </div>
          <button
            onClick={() => change((a) => (a.breakBefore = !a.breakBefore))}
          >
            {s.breakBefore ? "取消模块前分页" : "模块前分页"}
          </button>
          {s.items.map((b, j) => (
            <div key={b.id}>
              <div className="entryTools flex items-center">
                <button
                  title="上移"
                  disabled={!j}
                  onClick={() =>
                    change((a) => (a.items = arrayMove(a.items, j, j - 1)))
                  }
                >
                  <ChevronUp />
                </button>
                <button
                  title="下移"
                  disabled={j === s.items.length - 1}
                  onClick={() =>
                    change((a) => (a.items = arrayMove(a.items, j, j + 1)))
                  }
                >
                  <ChevronDown />
                </button>
                <button
                  title="复制条目"
                  onClick={() =>
                    change((a) =>
                      a.items.splice(j + 1, 0, {
                        ...structuredClone(b),
                        id: uid(),
                      }),
                    )
                  }
                >
                  <Copy />
                </button>
                <button
                  title="删除条目"
                  onClick={() => change((a) => a.items.splice(j, 1))}
                >
                  <Trash2 />
                </button>
              </div>
              <Tree b={b} />
            </div>
          ))}
          <button onClick={() => change((a) => a.items.push(entry()))}>
            ＋ 经历
          </button>
          <button
            onClick={() =>
              change((a) => a.items.push(entry("", "", "", "", true)))
            }
          >
            ＋ 正文
          </button>
        </div>
      )}
    </div>
  );
}
export function Sections({ p }: { p: Project }) {
  const ss = p.doc.sections;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <aside className="sections">
      <h3>
        简历模块 <small>{ss.length}</small>
      </h3>
      <ProfileTree p={p} />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id)
            edit(
              (q) =>
                (q.doc.sections = arrayMove(
                  q.doc.sections,
                  ss.findIndex((s) => s.id === active.id),
                  ss.findIndex((s) => s.id === over.id),
                )),
            );
        }}
      >
        <SortableContext items={ss} strategy={verticalListSortingStrategy}>
          {ss.map((s, i) => (
            <Row key={s.id} p={p} s={s} i={i} />
          ))}
        </SortableContext>
      </DndContext>
      <label className="add">
        <Plus /> 添加模块
        <select
          aria-label="添加模块"
          value=""
          onChange={(e) => {
            const k = e.target.value as Kind;
            const title = k === "custom" ? prompt("自定义模块名称") : labels[k];
            if (!title) return;
            const s = section(k, title);
            edit((q) => q.doc.sections.push(s));
            select(s.id);
            requestAnimationFrame(() =>
              document
                .querySelector('[data-section="' + s.id + '"]')
                ?.scrollIntoView({ block: "center" }),
            );
          }}
        >
          <option value="" disabled>
            选择模块
          </option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <p className="note">
        拖动左侧手柄排序。点击模块可管理条目，正文可在纸上直接编辑。
      </p>
      {ss.some((s) => s.kind === "custom") && (
        <p className="note">自定义模块默认放入主栏，双栏时可手动调整。</p>
      )}
      {p.diagnostics && (
        <details>
          <summary>导入诊断 · 请核对</summary>
          <pre className="whitespace-pre-wrap break-all">
            {JSON.stringify(p.diagnostics, null, 1)}
          </pre>
        </details>
      )}
    </aside>
  );
}
