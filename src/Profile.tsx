import { edit, select, useFile } from "./store";
import { type Project } from "./core/model";
import { entry, section } from "./core/catalog";
import { format } from "./format";
import { Plain } from "./Rich";
const keys = ["name", "role", "contact"] as const;
type Key = (typeof keys)[number];
const labels = {
  name: "姓名",
  role: "求职方向",
  contact: "电话 · 邮箱 · 城市",
};
const lines = (p: Project): NonNullable<Project["doc"]["profile"]["lines"]> =>
  p.doc.profile.lines ?? keys.map((key) => ({ key }));
export function Profile({ p, live }: { p: Project; live: boolean }) {
  return (
    <div>
      {lines(p)
        .filter((x) => !x.hidden)
        .map(({ key, align }) => {
          const Tag = key === "name" ? "h1" : key === "role" ? "strong" : "div",
            v = p.doc.profile[key];
          return (
            <Tag
              key={key}
              data-info={key}
              onFocus={() => live && select("profile:" + key)}
              style={{
                textAlign: align,
                ...format(p.doc.profile.styles?.[key]),
              }}
            >
              {live ? (
                <Plain
                  value={v}
                  hint={labels[key]}
                  change={(value) =>
                    edit((q) => (q.doc.profile[key] = value), key)
                  }
                />
              ) : (
                v || <br />
              )}
            </Tag>
          );
        })}
    </div>
  );
}
export function ProfileTree({ p }: { p: Project }) {
  const selected = useFile((s) => s.selected),
    list = lines(p);
  return (
    <details
      className="personalTree"
      key={String(selected.startsWith("profile:"))}
      open={selected.startsWith("profile:") || undefined}
    >
      <summary>个人信息</summary>
      {list.map(({ key, hidden, align }, i) => {
        const id = "profile:" + key;
        return (
          <div key={key} className={selected === id ? "chosenField" : ""}>
            <button
              onClick={() => {
                select(id);
                const node = document.querySelector<HTMLElement>(
                  '.paper [data-info="' + key + '"] [contenteditable]',
                );
                node?.scrollIntoView({ block: "center" });
                node?.focus();
              }}
            >
              {hidden ? "隐藏 · " : ""}
              {labels[key]} · {p.doc.profile[key].slice(0, 14)}
            </button>
            {selected === id && (
              <>
                <input
                  aria-label="个人信息内容"
                  value={p.doc.profile[key]}
                  onChange={(e) =>
                    edit((q) => (q.doc.profile[key] = e.target.value), key)
                  }
                />
                <div className="flex flex-wrap">
                  {[-1, 1].map((d) => (
                    <button
                      key={d}
                      disabled={!list[i + d]}
                      onClick={() =>
                        edit((q) => {
                          const a = lines(q);
                          a.splice(i + d, 0, a.splice(i, 1)[0]);
                          q.doc.profile.lines = a;
                        })
                      }
                    >
                      {d < 0 ? "↑" : "↓"}
                    </button>
                  ))}
                  <button
                    onClick={() =>
                      edit((q) => {
                        const a = lines(q);
                        a[i].hidden = !hidden;
                        q.doc.profile.lines = a;
                      })
                    }
                  >
                    {hidden ? "显示" : "隐藏"}
                  </button>
                  <button
                    onClick={() =>
                      edit((q) => {
                        const a = lines(q);
                        a.splice(i, 1);
                        q.doc.profile.lines = a;
                        q.doc.profile[key] = "";
                      })
                    }
                  >
                    删除
                  </button>
                  <select
                    aria-label="个人信息对齐"
                    value={align ?? ""}
                    onChange={(e) =>
                      edit((q) => {
                        const a = lines(q);
                        a[i].align = (e.target.value ||
                          undefined) as typeof align;
                        q.doc.profile.lines = a;
                      })
                    }
                  >
                    {["", "left", "center", "right"].map((s, i) => (
                      <option value={s} key={s}>
                        {["默认", "左", "中", "右"][i]}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() =>
                      edit((q) => {
                        const s = section(
                          "custom",
                          "补充信息",
                          entry(q.doc.profile[key]),
                        );
                        q.doc.sections.push(s);
                      })
                    }
                  >
                    复制为条目
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}
      {keys
        .filter((k) => !list.some((x) => x.key === k))
        .map((key) => (
          <button
            key={key}
            onClick={() =>
              edit((q) => (q.doc.profile.lines = [...lines(q), { key }]))
            }
          >
            ＋ {labels[key]}
          </button>
        ))}
      <button
        onClick={() =>
          document
            .querySelector<HTMLElement>(".paper .portrait,.paper .photoAdd")
            ?.click()
        }
      >
        头像
      </button>
    </details>
  );
}
