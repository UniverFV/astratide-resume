import { create } from "zustand";
import { commit } from "./storage.ts";
import type { Project } from "./core/model.ts";
type State = {
  p: Project | null;
  past: Project[];
  future: Project[];
  status: string;
  selected: string;
};
const empty = { past: [], future: [], status: "本地已保存", selected: "" };
export const useFile = create<State>(() => ({ ...empty, p: null }));
export const select = (selected: string) => useFile.setState({ selected });
let temporary = false;
export function draft(p: Project | null) {
  open(p);
  temporary = !!p;
}
let saved = 0,
  busy = false,
  key = "",
  last = 0;
export function open(p: Project | null) {
  temporary = false;
  key = "";
  saved = p?.rev ?? 0;
  useFile.setState({ ...empty, p });
}
export async function save() {
  if (busy || temporary) return;
  busy = true;
  try {
    for (;;) {
      const { p } = useFile.getState();
      if (!p || p.rev === saved) break;
      useFile.setState({ status: "保存中…" });
      await commit(p, saved);
      saved = p.rev;
      try {
        const item = sessionStorage.getItem("astratide-pending");
        if (item) {
          const { p: pending } = JSON.parse(item);
          if (pending.doc.id === p.doc.id && pending.rev <= saved)
            sessionStorage.removeItem("astratide-pending");
        }
      } catch {
        /* A blocked session store must not affect IndexedDB. */
      }
    }
    useFile.setState({ status: empty.status });
  } catch (e) {
    if (typeof window !== "undefined")
      window.dispatchEvent(new Event("save-failed"));
    useFile.setState({
      status:
        "保存失败 · " +
        (e instanceof Error && e.message.includes("窗口")
          ? e.message
          : "检查空间或备份"),
    });
  } finally {
    busy = false;
  }
}
function update(next: Project, past: Project[], future: Project[]) {
  const old = useFile.getState().p!;
  useFile.setState({
    p: { ...next, rev: old.rev + 1, doc: { ...next.doc, updated: Date.now() } },
    past: past.slice(-60),
    future,
  });
  void save();
}
export function edit(fn: (p: Project) => void, group = "") {
  const { p, past } = useFile.getState();
  if (!p) return;
  const q = structuredClone(p);
  fn(q);
  const join = group && group === key && Date.now() - last < 650;
  key = group;
  last = Date.now();
  update(q, join ? past : [...past, p], []);
}
export function history(redo = false) {
  key = "";
  const { p, past, future } = useFile.getState();
  if (!p) return;
  if (redo && future.length) update(future[0], [...past, p], future.slice(1));
  if (!redo && past.length)
    update(past.at(-1)!, past.slice(0, -1), [p, ...future]);
}
export const dirty = () =>
  !temporary && (busy || (useFile.getState().p?.rev ?? 0) !== saved);
window.addEventListener("beforeunload", (e) => {
  if (dirty()) {
    journal();
    e.preventDefault();
    e.returnValue = true;
  }
});

// A reload may interrupt an IndexedDB transaction. Only replay against the exact prior revision.
function journal() {
  const { p, status } = useFile.getState();
  if (p && !temporary && dirty() && !status.startsWith("保存失败")) {
    try {
      sessionStorage.setItem("astratide-pending", JSON.stringify({ p, saved }));
    } catch {
      /* Storage denied or quota exceeded. beforeunload already warns. */
    }
  }
}
window.addEventListener("pagehide", journal);
