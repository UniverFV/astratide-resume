import { PagePanel } from "./Pages";
import { Inspector } from "./Fields";
import { photoDialog } from "./Photos";
import { useFile, edit } from "./store";
import {
  current,
  bind,
  bindingFor,
  cn,
  en,
  type Project,
  type ResumeStyle,
  type ResumeLayout,
} from "./core/model";
import { Gallery } from "./Gallery";
import { catalog, applyTemplate, label } from "./core/catalog";
import { cropPhoto, Place, move } from "./Crop";
function range(
  name: string,
  v: number,
  min: number,
  max: number,
  fn: (n: number) => void,
  step = 1,
) {
  return (
    <label>
      {name}
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => fn(+e.target.value)}
      />
      <output>{+v.toFixed(2)}</output>
    </label>
  );
}
function choice<T extends string>(
  name: string,
  v: T,
  list: readonly T[],
  fn: (n: T) => void,
  names?: string[],
) {
  return (
    <label>
      {name}
      <select
        aria-label={name}
        value={v}
        onChange={(e) => fn(e.target.value as T)}
      >
        {list.map((x, i) => (
          <option key={x} value={x}>
            {names?.[i] ?? x}
          </option>
        ))}
      </select>
    </label>
  );
}
function color(name: string, v: string, fn: (v: string) => void) {
  return (
    <label>
      {name}
      <input
        type="color"
        aria-label={name}
        value={v}
        onChange={(e) => fn(e.target.value)}
      />
    </label>
  );
}
export function Settings({
  p,
  review = false,
}: {
  p: Project;
  review?: boolean;
}) {
  const { style: s, layout: l } = current(p),
    id = useFile((st) => st.selected),
    a = p.doc.sections.find((a) => a.id === id),
    b = bindingFor(p, id);
  const style = (v: Partial<ResumeStyle>) =>
    edit(
      (q) => Object.assign(current(q).style, v),
      "style" + Object.keys(v)[0],
    );
  const layout = (v: Partial<ResumeLayout>) =>
    edit(
      (q) => Object.assign(current(q).layout, v),
      "layout" + Object.keys(v)[0],
    );
  const ids = Array.from(
    new Set([
      ...catalog.map((r) => r.template.id),
      ...p.templates.map((t) => t.id),
    ]),
  );
  return (
    <aside className="settings">
      <h3>全局设置</h3>
      <p className="scope">
        以下设置将调整整份简历的默认样式，已单独设置的局部样式不受对应属性影响。
      </p>
      {!a && <p className="scope">选中模块或其字段以调整模块样式。</p>}
      <Inspector p={p} />
      {!review && <Gallery project={p} />}
      {!review && <PagePanel p={p} />}
      {!review &&
        choice(
          "当前模板",
          p.doc.templateId,
          ids,
          (v) => edit((q) => applyTemplate(q, v)),
          ids.map(label),
        )}
      <div className="toggle">
        {["单栏", "双栏"].map((t, i) => (
          <button
            key={t}
            className={l.dual === !!i ? "on" : ""}
            onClick={() => layout({ dual: !!i })}
          >
            {t}
          </button>
        ))}
      </div>
      {l.dual && (
        <>
          {range("左栏 %", l.left, 20, 80, (left) => layout({ left }))}
          {range("栏间距", l.gap, 0, 40, (gap) => layout({ gap }))}
          {choice(
            "侧栏位置",
            String(l.side),
            ["0", "1"],
            (v) => layout({ side: v === "0" ? 0 : 1 }),
            ["左", "右"],
          )}
          {choice(
            "个人信息",
            l.profile,
            ["side", "top"],
            (profile) => layout({ profile }),
            ["侧栏", "顶部"],
          )}
          {color("侧栏背景", s.background, (background) =>
            style({ background }),
          )}
        </>
      )}
      {a && (
        <details open key={id}>
          <summary>模块设置 · {a.title}</summary>
          <p className="scope">以下设置仅作用于当前模块。</p>
          {(["titleFont", "body"] as const).map((k) => (
            <div key={k}>
              <b>{k === "body" ? "正文默认" : "模块标题"}</b>
              {(["cn", "en"] as const).map((lang) => (
                <label key={lang}>
                  {lang === "cn" ? "中文" : "西文"}
                  <select
                    value={b?.[k]?.[lang] ?? ""}
                    onChange={(e) =>
                      edit((q) =>
                        bind(q, id, {
                          [k]: {
                            ...b?.[k],
                            [lang]: e.target.value || undefined,
                          },
                        }),
                      )
                    }
                  >
                    <option value="">继承</option>
                    {(lang === "cn" ? cn : en).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                字重
                <select
                  value={String(b?.[k]?.bold ?? "")}
                  onChange={(e) =>
                    edit((q) =>
                      bind(q, id, {
                        [k]: {
                          ...b?.[k],
                          bold: e.target.value
                            ? e.target.value === "true"
                            : undefined,
                        },
                      }),
                    )
                  }
                >
                  <option value="">继承</option>
                  <option value="true">加粗</option>
                  <option value="false">常规</option>
                </select>
              </label>
            </div>
          ))}
          {color("正文颜色", b?.body?.ink ?? s.ink, (ink) =>
            edit((q) => bind(q, id, { body: { ...b?.body, ink } })),
          )}
          {range(
            "模块行距",
            b?.leading ?? s.line,
            1,
            3,
            (leading) => edit((q) => bind(q, id, { leading })),
            0.05,
          )}
          {range("内边距", b?.pad ?? 0, 0, 16, (pad) =>
            edit((q) => bind(q, id, { pad })),
          )}
          {color("标题背景", b?.fill ?? "#ffffff", (fill) =>
            edit((q) => bind(q, id, { fill })),
          )}
          {color("模块颜色", b?.accent ?? s.accent, (accent) =>
            edit((q) => bind(q, id, { accent }), "accent"),
          )}
          {range("标题大小", b?.heading ?? s.heading, 9, 32, (heading) =>
            edit((q) => bind(q, id, { heading }), "heading"),
          )}
          {range(
            "正文大小",
            b?.size ?? s.size,
            8,
            20,
            (size) => edit((q) => bind(q, id, { size }), "size"),
            0.5,
          )}
          {range("段前留白", b?.space ?? s.space, 0, 40, (space) =>
            edit((q) => bind(q, id, { space }), "space"),
          )}
          <button
            onClick={() =>
              edit((q) =>
                bind(q, id, {
                  body: undefined,
                  titleFont: undefined,
                  leading: undefined,
                  pad: undefined,
                  fill: undefined,
                  heading: undefined,
                  accent: undefined,
                  size: undefined,
                  space: undefined,
                }),
              )
            }
          >
            恢复全局样式
          </button>
        </details>
      )}
      <details open>
        <summary>全局样式</summary>
        {choice(
          "页首",
          s.header ?? "basic",
          ["basic", "stripe", "banner", "center", "split"],
          (header) => style({ header }),
          ["基础", "顶线", "色带", "居中", "左右"],
        )}
        {choice(
          "标题样式",
          s.decoration,
          ["plain", "bar", "caps", "band", "outline", "margin", "tag"],
          (decoration) => style({ decoration }),
          ["普通", "竖线", "小型大写", "色底", "边框", "左标签", "标签"],
        )}
        {range(
          "线宽",
          s.thickness ?? 1,
          0.25,
          4,
          (thickness) => style({ thickness }),
          0.25,
        )}
        {color("线色", s.ruleColor ?? s.accent, (ruleColor) =>
          style({ ruleColor }),
        )}
        <button
          onClick={() =>
            edit((q) => {
              const t = current(q);
              const origin =
                catalog.find((r) => r.template.id === t.id) ?? catalog[0];
              t.style = structuredClone(origin.template.style);
            })
          }
        >
          恢复默认全局样式
        </button>
        <div className="swatches">
          {["#205484", "#116960", "#6346a6", "#ad542a", "#333333"].map(
            (accent) => (
              <button
                key={accent}
                title={accent}
                style={{ background: accent }}
                onClick={() => style({ accent })}
              />
            ),
          )}
          <input
            aria-label="主题颜色"
            type="color"
            value={s.accent}
            onChange={(e) => style({ accent: e.target.value })}
          />
        </div>
        {color("正文颜色", s.ink, (ink) => style({ ink }))}
        {choice("中文字体", s.cn, cn, (cn) => style({ cn }), [
          "微软雅黑",
          "宋体",
          "楷体",
          "黑体",
        ])}
        {choice("西文字体", s.en, en, (en) => style({ en }))}
        {range("标题 pt", s.heading, 9, 32, (heading) => style({ heading }))}
        {range("正文 pt", s.size, 8, 20, (size) => style({ size }), 0.5)}
        {range("字重", s.weight, 300, 800, (weight) => style({ weight }), 100)}
        {choice(
          "标题对齐",
          s.align,
          ["left", "center", "right"],
          (align) => style({ align }),
          ["靠左", "居中", "靠右"],
        )}
        <label>
          标题分隔线
          <input
            type="checkbox"
            checked={s.rule}
            onChange={() => style({ rule: !s.rule })}
          />
        </label>
        {choice(
          "日期对齐",
          l.date,
          ["right", "inline"],
          (date) => layout({ date }),
          ["右对齐", "跟随标题"],
        )}
      </details>
      <details open>
        <summary>间距与边距</summary>
        {range("行高", s.line, 1.15, 2.5, (line) => style({ line }), 0.05)}
        {range("段落 pt", s.paragraph, 0, 24, (paragraph) =>
          style({ paragraph }),
        )}
        {range("模块 pt", s.space, 0, 40, (space) => style({ space }))}
        {["上", "右", "下", "左"].map((n, i) => (
          <div key={i}>
            {range(n + "边距 pt", l.margin[i], 0, 90, (v) => {
              const margin = structuredClone(l.margin);
              margin[i] = v;
              layout({ margin });
            })}
          </div>
        ))}
      </details>
      <details>
        <summary>个人头像</summary>
        {p.doc.graphics
          ?.filter((g) => g.key !== p.doc.profile.photo)
          .map((g, i) => (
            <button key={g.key} onClick={() => photoDialog(g.key)}>
              调整图片 {i + 1}
              {g.position === "hidden" ? "（未显示）" : ""}
            </button>
          ))}
        <Place p={p} />
        {range("边框粗细", s.border ?? 0, 0, 6, (border) => style({ border }))}
        {color("边框颜色", s.edge ?? s.accent, (edge) => style({ edge }))}
        {choice(
          "图片适配",
          s.fit ?? "cover",
          ["cover", "contain"],
          (fit) => style({ fit }),
          ["填满", "完整"],
        )}
        {choice(
          "形状",
          s.shape ?? "natural",
          ["natural", "square", "circle", "rounded"],
          (shape) => style({ shape }),
          ["原比", "矩形", "圆形", "圆角"],
        )}
        {p.doc.profile.photo && (
          <button onClick={() => cropPhoto(p)}>重新裁剪</button>
        )}
        {choice(
          "显示位置",
          s.photo,
          ["left", "right", "none"],
          (photo) =>
            photo === "none"
              ? style({ photo })
              : move({ anchor: photo === "left" ? 3 : 5 }),
          ["左", "右", "隐藏"],
        )}
        <label className="btn">
          {p.doc.profile.photo ? "更换照片" : "上传照片"}
          <input
            hidden
            type="file"
            accept="image/png,image/jpeg"
            aria-label="上传头像"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void cropPhoto(p, f);
              e.target.value = "";
            }}
          />
        </label>
        {p.doc.profile.photo && (
          <button
            onClick={() =>
              edit((q) => {
                q.doc.graphics = q.doc.graphics?.filter(
                  (g) => g.key !== q.doc.profile.photo,
                );
                delete q.assets[q.doc.profile.photo!];
                delete q.doc.profile.photo;
                delete q.doc.profile.crop;
                delete q.doc.profile.frame;
              })
            }
          >
            移除头像
          </button>
        )}
      </details>
    </aside>
  );
}
