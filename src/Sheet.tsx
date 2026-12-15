import { format } from "./format";
import { Profile } from "./Profile";
import { useLayout } from "./Pages";
import { Item } from "./Fields";
import { position } from "./Crop";
import { Photo, PhotoEditor, Pictures } from "./Photos";
import { type CSSProperties } from "react";
import { current, track, bindingFor, type Project } from "./core/model";
import { edit, select, useFile } from "./store";
import { Plain } from "./Rich";

export function Sheet({ p, live = false }: { p: Project; live?: boolean }) {
  const { style: s, layout: l } = current(p),
    { sections, profile } = p.doc;
  const ref = useLayout(p, live);
  const selected = useFile((st) => (live ? st.selected : ""));
  const a = position(p),
    has = !!profile.photo && s.photo !== "none",
    anch = a.anchor % 3,
    center = s.header === "center" || s.align === "center";
  const header = (
    <header
      className={
        "profile head-" +
        s.header +
        (has
          ? " hasPhoto " +
            (anch === 1 ? "stack" : anch ? "east" : "west") +
            (center ? " balanced" : "")
          : "")
      }
      data-anchor={a.anchor}
      style={
        {
          textAlign: s.align,
          "--slot": a.width + (Math.abs(a.dx) * 144) / 25.4 + "pt",
          "--edge": ["start", "center", "end"][Math.floor(a.anchor / 3)],
        } as CSSProperties
      }
    >
      <Photo p={p} live={live} />
      <Profile p={p} live={live} />{" "}
    </header>
  );
  function group(t: string) {
    return sections
      .filter((a) => !a.hidden && track(p, a) === t)
      .map((a) => {
        const b = bindingFor(p, a.id);
        return (
          <section
            key={a.id}
            data-section={a.id}
            data-kind={a.kind}
            data-break={a.breakBefore || undefined}
            className={selected === a.id ? "picked" : ""}
            onFocus={() => live && select(a.id)}
            onClick={() => live && select(a.id)}
            style={{
              ...format(b?.body),
              ...({
                "--cn": b?.body?.cn ?? s.cn,
                "--en": b?.body?.en ?? s.en,
              } as CSSProperties),
              lineHeight: b?.leading,
              padding: (b?.pad ?? 0) + "pt",
              marginTop: (b?.space ?? s.space) + "pt",
              fontSize: (b?.size ?? s.size) + "pt",
            }}
          >
            <h2
              style={{
                textAlign: s.align,
                fontSize: (b?.heading ?? s.heading) + "pt",
                color: b?.accent ?? s.accent,
                backgroundColor: b?.fill,
                ...format(b?.titleFont),
                ...format({ ...b?.titleFont, ...a.titleStyle }),
                borderBottom: s.rule
                  ? (s.thickness ?? 1) +
                    "pt solid " +
                    (s.ruleColor ?? "currentColor")
                  : "none",
              }}
            >
              {live ? (
                <Plain
                  value={a.title}
                  hint="模块标题"
                  change={(v) =>
                    edit(
                      (q) =>
                        (q.doc.sections.find((x) => x.id === a.id)!.title = v),
                      a.id,
                    )
                  }
                />
              ) : (
                a.title
              )}
            </h2>
            {a.items.map((b) => (
              <Item
                key={b.id}
                b={b}
                live={live}
                inline={l.date === "inline"}
                section={a.id}
              />
            ))}
          </section>
        );
      });
  }
  const side = l.dual && l.profile === "side";
  return (
    <div className={"paper theme-" + s.decoration} ref={ref}>
      <div className="edges" aria-hidden />
      <div
        className="flow"
        style={
          {
            padding: l.margin.map((n) => n + "pt").join(" "),
            fontFamily: s.en + ", " + s.cn + ", sans-serif",
            fontSize: s.size + "pt",
            lineHeight: s.line,
            color: s.ink,
            fontWeight: s.weight,
            "--accent": s.accent,
            "--cn": s.cn,
            "--en": s.en,
            "--para": s.paragraph + "pt",
            "--entry-gap": (s.entryGap ?? 6) + "pt",
          } as CSSProperties
        }
      >
        {live && <PhotoEditor p={p} />}
        <Pictures p={p} live={live} />
        {!side && header}
        {group("top")}
        <div
          className="tracks"
          style={{
            gridTemplateColumns: l.dual
              ? l.left + "fr " + (100 - l.left) + "fr"
              : "1fr",
            gap: l.gap + "pt",
          }}
        >
          {(l.dual
            ? l.side
              ? ["main", "side"]
              : ["side", "main"]
            : ["main"]
          ).map((t) =>
            t === "side" ? (
              <div
                key={t}
                className="rail"
                style={{ background: s.background }}
              >
                {side && header}
                {group(t)}
              </div>
            ) : (
              <div key={t}>{group(t)}</div>
            ),
          )}
        </div>
        <Pictures p={p} live={live} bottom />
      </div>
    </div>
  );
}
export function excess(el: HTMLElement) {
  return Math.max(
    0,
    Math.ceil(
      ((el.scrollHeight -
        Math.ceil((Number(el.dataset.pages || 1) * 297 * 96) / 25.4) -
        1) *
        25.4) /
        96,
    ),
    Math.ceil(((el.scrollWidth - el.clientWidth) * 25.4) / 96),
  );
}
export async function printSheet() {
  if (typeof window.print !== "function")
    return alert(
      "此浏览器不支持打印。请下载 JSON 备份，在电脑浏览器恢复后导出 PDF。",
    );
  await document.fonts?.ready;
  const el = document.querySelector<HTMLElement>(".workspace .paper")!;
  await Promise.all(
    Array.from(el.querySelectorAll("img"), (i) => i.decode?.()),
  );
  el.dispatchEvent(new Event("repaginate"));
  if (excess(el) || el.dataset.unsafe === "true")
    return alert("内容超出 A4，请减小字号、间距或页边距后再导出。");
  if (!el.innerText.trim() && !el.querySelector("img"))
    return alert("请先填写简历");
  if (
    confirm(
      (innerWidth < 1200
        ? "若系统未提供 PDF 保存，请下载备份并在电脑浏览器恢复后导出。\n"
        : "") +
        "选择「另存为 PDF」 • A4 纵向 • 缩放 100% • 无边距 • 关闭页眉页脚 • 开启背景图形",
    )
  )
    window.print();
}
