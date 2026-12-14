import { cropPhoto, move, position, usePicture } from "./Crop";
import { useRef } from "react";
import { create } from "zustand";
import { createPortal } from "react-dom";
import { edit, useFile } from "./store";
import { portrait } from "./storage";
import {
  current,
  roles,
  type Graphic,
  type Project,
  type Role,
  type ResumeStyle,
} from "./core/model";
const focus = create<{ key?: string }>(() => ({}));
export function photoDialog(key?: string) {
  focus.setState({ key });
}
const names = ["个人头像", "普通图片", "Logo", "装饰", "背景", "未确定"];
const slot = "new-photo";
export function Photo({
  p,
  live,
  g,
}: {
  p: Project;
  live: boolean;
  g?: Graphic;
}) {
  const s = current(p).style,
    profile = p.doc.profile,
    key = g?.key ?? profile.photo;
  const a = position(p),
    pic = usePicture(
      key ? p.assets[key] : undefined,
      g ? undefined : profile.frame,
    ),
    click = useRef(0),
    dragged = useRef(false);
  if (!g && (!key || s.photo === "none"))
    return live ? (
      <button
        className="photoAdd"
        title={key ? "显示头像" : "上传个人照片"}
        data-caption={key ? "显示照片" : "＋ 证件照"}
        onClick={() =>
          key
            ? edit((q) => (current(q).style.photo = "right"))
            : photoDialog(slot)
        }
      />
    ) : null;
  if (!key) return null;
  const crop = g ?? profile.crop,
    round = s.shape === "circle",
    natural = !s.shape || s.shape === "natural";
  const pos = (crop?.x ?? 50) + "% " + (crop?.y ?? 50) + "%";
  return (
    <div
      role={live ? "button" : undefined}
      tabIndex={live ? 0 : undefined}
      title={live ? "编辑图片" : undefined}
      onKeyDown={(e) => {
        if (live && e.key === "Enter") photoDialog(key);
      }}
      onClick={() => {
        if (!live || dragged.current) return;
        if (g) photoDialog(key);
        else {
          clearTimeout(click.current);
          click.current = window.setTimeout(() => photoDialog(key), 340);
        }
      }}
      onDoubleClick={() => {
        if (live && !g) {
          clearTimeout(click.current);
          photoDialog();
          void cropPhoto(p);
        }
      }}
      onPointerDown={(e) => {
        if (!live || g) return;
        e.preventDefault();
        dragged.current = false;
        const el = e.currentTarget,
          zoom = el.getBoundingClientRect().width / el.offsetWidth,
          resize = (e.target as HTMLElement).tagName === "I";
        el.setPointerCapture(e.pointerId);
        el.onpointermove = (m) => {
          const x = (m.clientX - e.clientX) / zoom,
            y = (m.clientY - e.clientY) / zoom;
          if (Math.abs(x) + Math.abs(y) < 3) return;
          dragged.current = true;
          el.classList.add("moving");
          const offset = (n: number) =>
            Math.abs(n) < 0.5 ? 0 : Math.min(6, Math.max(-6, n));
          move(
            resize
              ? { width: Math.max(24, Math.min(100, a.width + x * 0.75)) }
              : {
                  dx: offset(a.dx + (x * 25.4) / 96),
                  dy: offset(a.dy + (y * 25.4) / 96),
                },
            "drag-photo",
          );
        };
        el.onlostpointercapture = () => {
          el.onpointermove = null;
          el.classList.remove("moving");
        };
      }}
      className={
        g
          ? "picture " + (g.role === "background" ? "backdrop" : "")
          : "portrait"
      }
      style={{
        cursor: live ? "pointer" : "auto",
        flex: "none",
        ...(!g
          ? {
              transform: "translate(" + a.dx + "mm," + a.dy + "mm)",
              marginBlock: Math.abs(a.dy) + "mm",
              marginInline: Math.abs(a.dx) + "mm",
            }
          : {}),
        width: (g?.width ?? a.width) + "pt",
        maxWidth: g ? "100%" : "45%",
        aspectRatio: g
          ? g.width / g.height
          : round
            ? 1
            : pic
              ? pic.ratio
              : natural
                ? undefined
                : s.width / (s.height ?? s.width * 1.25),
        overflow: "hidden",
        borderRadius: g ? 0 : round ? "50%" : s.shape === "rounded" ? "14%" : 0,
        border: g
          ? undefined
          : (s.border ?? 0) + "pt solid " + (s.edge ?? s.accent),
        marginLeft: g?.position === "end" ? "auto" : undefined,
      }}
    >
      <img
        alt=""
        draggable={false}
        src={pic?.src ?? p.assets[key]}
        style={{
          display: "block",
          width: "100%",
          maxWidth: "100%",
          maxHeight: "none",
          height: natural && !g && !pic ? "auto" : "100%",
          objectFit: g ? "cover" : (s.fit ?? "cover"),
          margin: 0,
          objectPosition: pos,
          transformOrigin: pos,
          transform: "scale(" + (crop?.zoom ?? 1) + ")",
        }}
      />
      {live && !g && <i title="拖动调整尺寸" />}
    </div>
  );
}
export function Pictures({
  p,
  live,
  bottom = false,
}: {
  p: Project;
  live: boolean;
  bottom?: boolean;
}) {
  return p.doc.graphics
    ?.filter(
      (g) =>
        g.position !== "hidden" &&
        g.key !== p.doc.profile.photo &&
        (g.position === "bottom") === bottom,
    )
    .map((g) => <Photo key={g.key} p={p} live={live} g={g} />);
}
function graphic(key: string): Graphic {
  return {
    key,
    position: "hidden",
    role: "unknown",
    width: 80,
    height: 96,
    x: 50,
    y: 50,
    zoom: 1,
  };
}
function setRole(q: Project, key: string, role: Role) {
  const doc = q.doc,
    list = (doc.graphics ??= []),
    profile = doc.profile;
  let item = list.find((x) => x.key === key);
  if (!item) {
    item = graphic(key);
    list.push(item);
  }
  if (profile.photo === key && role !== "avatar") {
    Object.assign(item, profile.crop);
    delete profile.photo;
    delete profile.crop;
    delete profile.frame;
  }
  if (role === "avatar") {
    if (profile.photo && profile.photo !== key) {
      let old = list.find((g) => g.key === profile.photo);
      if (!old) {
        old = graphic(profile.photo);
        list.push(old);
      }
      Object.assign(old, profile.crop, { position: "hidden", role: "unknown" });
    }
    delete profile.frame;
    profile.photo = key;
    profile.crop = { x: item.x, y: item.y, zoom: item.zoom };
    const s = current(q).style;
    if (s.photo === "none") s.photo = "right";
    s.shape ??= "square";
  } else
    item.position =
      role === "unknown" ? "hidden" : role === "content" ? "bottom" : "top";
  item.role = role;
}
export function PhotoEditor({ p }: { p: Project }) {
  const key = focus((s) => s.key);
  if (!key || (key !== slot && !p.assets[key])) return null;
  const isNew = key === slot,
    avatar = isNew || key === p.doc.profile.photo,
    g = p.doc.graphics?.find((x) => x.key === key),
    style = current(p).style;
  function adjust(v: Partial<ResumeStyle>) {
    edit((q) => Object.assign(current(q).style, v));
  }
  function change(v: Partial<Graphic>) {
    edit(
      (q) => {
        if (avatar) {
          Object.assign((q.doc.profile.crop ??= { x: 50, y: 50, zoom: 1 }), v);
        } else
          Object.assign(
            q.doc.graphics!.find((a) => a.key === key)!,
            v,
          );
      },
      "crop" + Object.keys(v)[0],
    );
  }
  const crop = avatar ? p.doc.profile.crop : g;
  return createPortal(
    <div className="veil">
      <div className="photos">
        <button style={{ float: "right" }} onClick={() => photoDialog()}>
          完成
        </button>
        <h3>{avatar ? "个人照片" : "图片校对"}</h3>
        {!isNew && (
          <>
            <div className="photoProof">
              <Photo p={p} live={false} g={avatar ? undefined : g} />
            </div>
            <select
              aria-label="图片角色"
              value={avatar ? "avatar" : (g?.role ?? "unknown")}
              onChange={(e) =>
                edit((q) => setRole(q, key, e.target.value as Role))
              }
            >
              {roles.map((r, i) => (
                <option key={r} value={r}>
                  {names[i]}
                </option>
              ))}
            </select>
            {avatar ? (
              <>
                <select
                  aria-label="头像形状"
                  value={style.shape ?? "natural"}
                  onChange={(e) =>
                    adjust({ shape: e.target.value as ResumeStyle["shape"] })
                  }
                >
                  <option value="natural">原比</option>
                  <option value="circle">圆形</option>
                  <option value="square">矩形</option>
                  <option value="rounded">圆角</option>
                </select>
                <select
                  aria-label="头像位置"
                  value={style.photo}
                  onChange={(e) =>
                    e.target.value === "none"
                      ? adjust({ photo: "none" })
                      : move({ anchor: e.target.value === "left" ? 3 : 5 })
                  }
                >
                  <option value="left">左侧</option>
                  <option value="right">右侧</option>
                  <option value="none">隐藏</option>
                </select>
              </>
            ) : (
              <select
                aria-label="图片位置"
                value={g?.position}
                onChange={(e) =>
                  change({ position: e.target.value as Graphic["position"] })
                }
              >
                {["hidden", "top", "start", "end", "bottom"].map((x, i) => (
                  <option key={x} value={x}>
                    {["隐藏", "顶部", "靠左", "靠右", "页尾"][i]}
                  </option>
                ))}
              </select>
            )}
            {avatar ? (
              <button
                onClick={() => {
                  photoDialog();
                  void cropPhoto(p);
                }}
              >
                重新裁剪
              </button>
            ) : (
              (["zoom", "x", "y", "width", "height"] as const).map((k, i) => (
                <label key={k}>
                  {["放大取景", "水平", "垂直", "宽度", "高度"][i]}
                  <input
                    aria-label={"图片" + k}
                    type="range"
                    min={[1, 0, 0, 24, 24][i]}
                    step={i === 0 ? 0.1 : 1}
                    max={
                      [10, 100, 100, avatar ? 100 : 540, avatar ? 140 : 780][i]
                    }
                    value={
                      k === "width" || k === "height"
                        ? ((avatar ? style[k] : g?.[k]) ?? 72)
                        : (crop?.[k] ?? (i ? 50 : 1))
                    }
                    onChange={(e) => {
                      const n = +e.target.value;
                      if (avatar && (k === "width" || k === "height"))
                        adjust({
                          [k]: n,
                          ...(k === "height"
                            ? {
                                shape:
                                  style.shape === "rounded"
                                    ? ("rounded" as const)
                                    : ("square" as const),
                              }
                            : {}),
                        });
                      else change({ [k]: n });
                    }}
                  />
                </label>
              ))
            )}
            <button
              onClick={() => {
                edit((q) => {
                  delete q.assets[key];
                  q.doc.graphics = q.doc.graphics?.filter((g) => g.key !== key);
                  if (avatar) {
                    delete q.doc.profile.photo;
                    delete q.doc.profile.crop;
                    delete q.doc.profile.frame;
                  }
                });
                photoDialog();
              }}
            >
              删除图片
            </button>
          </>
        )}
        <label className="btn">
          {isNew ? "选择照片" : "替换图片"}
          <input
            hidden
            aria-label="照片文件"
            type="file"
            accept="image/png,image/jpeg"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (avatar) {
                photoDialog();
                void cropPhoto(p, f);
                return;
              }
              try {
                const url = await portrait(f);
                if (
                  useFile.getState().p?.doc.id !== p.doc.id ||
                  focus.getState().key !== key
                )
                  return;
                const id = isNew ? crypto.randomUUID() : key;
                edit((q) => {
                  q.assets[id] = url;
                  if (avatar) {
                    q.doc.profile.photo = id;
                    delete q.doc.profile.crop;
                    delete q.doc.profile.frame;
                    if (current(q).style.photo === "none")
                      current(q).style.photo = "right";
                  } else
                    Object.assign(
                      q.doc.graphics!.find((x) => x.key === id)!,
                      { zoom: 1, x: 50, y: 50 },
                    );
                });
                photoDialog(id);
              } catch {
                alert("请使用 3 MB、1600 万像素以内的 PNG 或 JPEG");
              }
            }}
          />
        </label>
        <p>
          裁剪仅改变显示范围。原图中有敏感内容时，请替换为独立照片后再导出。
        </p>
      </div>
    </div>,
    document.body,
  );
}
