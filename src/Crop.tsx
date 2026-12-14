import { useState, useEffect, useRef } from "react";
import { create } from "zustand";
import { createPortal } from "react-dom";
import { edit, useFile } from "./store";
import {
  current,
  type Project,
  type Frame,
  type Placement,
} from "./core/model";
import { portrait } from "./storage";

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export function position(p: Project): Placement {
  const t = current(p),
    s = t.style;
  return (
    p.doc.positions?.[t.id] ??
    s.placement ?? {
      anchor: s.photo === "left" ? 3 : 5,
      dx: 0,
      dy: 0,
      width: s.width,
    }
  );
}
export function move(v: Partial<Placement>, group = "") {
  edit((q) => {
    const next = { ...position(q), ...v };
    (q.doc.positions ??= {})[q.doc.templateId] = next;
    if (v.anchor != null)
      current(q).style.photo = v.anchor % 3 === 0 ? "left" : "right";
  }, group);
}
export function Place({ p }: { p: Project }) {
  const a = position(p),
    s = current(p).style;
  return (
    <div className="places">
      <div className="nine">
        {[
          "左上",
          "中上",
          "右上",
          "左中",
          "居中",
          "右中",
          "左下",
          "中下",
          "右下",
        ].map((name, i) => (
          <button
            title={name}
            key={i}
            aria-pressed={a.anchor === i}
            onClick={() => move({ anchor: i, dx: 0, dy: 0 })}
          >
            {["↖", "↑", "↗", "←", "•", "→", "↙", "↓", "↘"][i]}
          </button>
        ))}
      </div>
      {(["dx", "dy", "width"] as const).map((k, i) => (
        <label key={k}>
          {["水平微调", "垂直微调", "显示宽度"][i]}
          <input
            aria-label={["水平微调", "垂直微调", "显示宽度"][i]}
            type="range"
            min={i === 2 ? 24 : -6}
            max={i === 2 ? 100 : 6}
            step={i === 2 ? 1 : 0.25}
            value={a[k]}
            onChange={(e) => move({ [k]: +e.target.value }, "placement" + k)}
          />
          <output>{(a[k] * (i === 2 ? 25.4 / 72 : 1)).toFixed(1)} mm</output>
        </label>
      ))}
      <button
        onClick={() =>
          edit((q) => {
            if (q.doc.positions) delete q.doc.positions[q.doc.templateId];
            const t = current(q);
            t.style.photo =
              (s.placement?.anchor ?? (t.layout.profile === "side" ? 3 : 5)) %
                3 ===
              0
                ? "left"
                : "right";
          })
        }
      >
        恢复照片布局
      </button>
    </div>
  );
}
type Draft = { src: string; id: string; old?: Frame; ratio: number };
const state = create<{ draft?: Draft }>(() => ({}));
export async function cropPhoto(p: Project, file?: File) {
  const f = p.doc.profile,
    s = current(p).style;
  try {
    const src = file ? await portrait(file) : p.assets[f.photo!];
    if (src && useFile.getState().p?.doc.id === p.doc.id)
      state.setState({
        draft: {
          src,
          id: p.doc.id,
          old: file ? undefined : f.frame,
          ratio:
            s.shape === "circle"
              ? 1
              : s.width / (s.height ?? (s.width * 4) / 3),
        },
      });
  } catch {
    alert("请使用有效的 PNG 或 JPEG，最大 3 MB、1600 万像素");
  }
}
function rotated(src: HTMLImageElement, turn: number) {
  const c = document.createElement("canvas"),
    ctx = c.getContext("2d")!;
  c.width = turn % 2 ? src.naturalHeight : src.naturalWidth;
  c.height = turn % 2 ? src.naturalWidth : src.naturalHeight;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((turn * Math.PI) / 2);
  ctx.drawImage(src, -src.naturalWidth / 2, -src.naturalHeight / 2);
  return c;
}
function cut(c: HTMLCanvasElement, f: Frame) {
  const r = document.createElement("canvas");
  r.width = Math.max(1, Math.round(c.width * f.w));
  r.height = Math.max(1, Math.round(c.height * f.h));
  r.getContext("2d")!.drawImage(c, -f.x * c.width, -f.y * c.height);
  return r;
}
export function usePicture(src?: string, f?: Frame) {
  const [pic, set] = useState<{ src: string; ratio: number }>();
  useEffect(() => {
    if (!src || !f) {
      set(undefined);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const c = cut(rotated(img, f.turn), f);
      set({ src: c.toDataURL(), ratio: c.width / c.height });
    };
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src, f?.turn, f?.x, f?.y, f?.w, f?.h]);
  return f ? pic : undefined;
}
export function Crop() {
  const d = state((s) => s.draft);
  return d ? createPortal(<Dialog d={d} />, document.body) : null;
}
function Dialog({ d }: { d: Draft }) {
  const img = useRef(new Image()),
    preview = useRef<HTMLCanvasElement>(null);
  const [canvas, C] = useState<HTMLCanvasElement>(),
    [f, F] = useState<Frame>(d.old ?? { x: 0, y: 0, w: 1, h: 1, turn: 0 }),
    [ratio, R] = useState(d.old ? 0 : d.ratio),
    [pan, P] = useState(false);
  function reset(c: HTMLCanvasElement, r: number, turn: number) {
    const k = (r * c.height) / c.width,
      w = r ? Math.min(1, k) : 1,
      h = r ? Math.min(1, 1 / k) : 1;
    F({ turn, w, h, x: (1 - w) / 2, y: (1 - h) / 2 });
    R(r);
  }
  useEffect(() => {
    const im = img.current;
    im.onload = () => {
      const c = rotated(im, f.turn);
      C(c);
      if (!d.old) reset(c, d.ratio, 0);
    };
    im.src = d.src;
    return () => {
      im.onload = null;
    };
  }, []);
  useEffect(() => {
    if (!canvas) return;
    const r = preview.current!;
    r.width = 180;
    r.height = Math.max(1, (180 * f.h * canvas.height) / (f.w * canvas.width));
    r.getContext("2d")!.drawImage(
      canvas,
      f.x * canvas.width,
      f.y * canvas.height,
      f.w * canvas.width,
      f.h * canvas.height,
      0,
      0,
      r.width,
      r.height,
    );
  }, [canvas, f]);
  const cancel = () => state.setState({ draft: undefined });
  if (!canvas)
    return (
      <div className="veil">
        <button onClick={cancel}>取消</button>
      </div>
    );
  const k = Math.min(440 / canvas.width, 390 / canvas.height),
    w = canvas.width * k,
    h = canvas.height * k;
  const scale = (n: number) => {
    const m = clamp(n, 0.05 / Math.min(f.w, f.h), 1 / Math.max(f.w, f.h)),
      a = f.w * m,
      b = f.h * m;
    F({
      ...f,
      w: a,
      h: b,
      x: clamp(f.x + (f.w - a) / 2, 0, 1 - a),
      y: clamp(f.y + (f.h - b) / 2, 0, 1 - b),
    });
  };
  return (
    <div className="veil cropper">
      <div role="dialog">
        <h2>裁剪证件照</h2>
        <div className="cropBody">
          <div
            className="cropArea"
            onWheel={(e) => scale(e.deltaY < 0 ? 0.91 : 1.1)}
          >
            <div
              className="cropSource"
              style={{
                width: w,
                height: h,
                transform: pan
                  ? "scale(" + Math.min(6, 1 / Math.max(f.w, f.h)) + ")"
                  : "",
                transformOrigin:
                  (f.x + f.w / 2) * 100 + "% " + (f.y + f.h / 2) * 100 + "%",
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                const el = e.currentTarget,
                  rect = el.getBoundingClientRect(),
                  resize = (e.target as HTMLElement).tagName === "I",
                  drag = pan || e.target === el;
                el.setPointerCapture(e.pointerId);
                el.onpointermove = (m) => {
                  const x = (m.clientX - e.clientX) / rect.width,
                    y = (m.clientY - e.clientY) / rect.height;
                  if (resize) {
                    let a = clamp(f.w + x, 0.04, 1 - f.x),
                      b = clamp(f.h + y, 0.04, 1 - f.y);
                    if (ratio) {
                      const r = (ratio * h) / w;
                      a = Math.min(a, (1 - f.y) * r);
                      b = a / r;
                    }
                    F({ ...f, w: a, h: b });
                  } else
                    F({
                      ...f,
                      x: clamp(f.x + x * (drag ? -1 : 1), 0, 1 - f.w),
                      y: clamp(f.y + y * (drag ? -1 : 1), 0, 1 - f.h),
                    });
                };
                el.onlostpointercapture = () => (el.onpointermove = null);
              }}
            >
              <canvas
                ref={(e) => {
                  if (e) {
                    e.width = canvas.width;
                    e.height = canvas.height;
                    e.getContext("2d")!.drawImage(canvas, 0, 0);
                  }
                }}
              />
              <div
                className="cropBox"
                style={{
                  left: f.x * w,
                  top: f.y * h,
                  width: f.w * w,
                  height: f.h * h,
                }}
              >
                <i />
              </div>
            </div>
          </div>
          <div>
            <p>实时预览</p>
            <canvas ref={preview} />
            <button onClick={() => P(!pan)}>
              {pan ? "切换到裁剪框" : "拖动图片"}
            </button>
            <button
              onClick={() => {
                const t = (f.turn + 1) % 4,
                  c = rotated(img.current, t);
                C(c);
                reset(c, ratio, t);
              }}
            >
              旋转 90°
            </button>
            <button
              onClick={() => {
                const c = rotated(img.current, 0);
                C(c);
                reset(c, d.ratio, 0);
                P(false);
              }}
            >
              重置
            </button>
          </div>
        </div>
        <p>拖动选区或右下角调整大小，滚轮缩放。框外拖动图片。</p>
        <div className="flex gap-2">
          {[
            ["自由", 0],
            ["1:1", 1],
            ["3:4", 0.75],
            ["2:3", 2 / 3],
          ].map(([label, r]) => (
            <button
              key={label}
              aria-pressed={ratio === r}
              onClick={() => reset(canvas, +r, f.turn)}
            >
              {label}
            </button>
          ))}
          <button onClick={() => scale(0.9)}>＋</button>
          <button onClick={() => scale(1.1)}>－</button>
          <span className="grow" />
          <button onClick={cancel}>取消</button>
          <button
            className="primary"
            onClick={() => {
              if (useFile.getState().p?.doc.id === d.id)
                edit((q) => {
                  const pr = q.doc.profile;
                  pr.photo ??= crypto.randomUUID();
                  q.assets[pr.photo] = d.src;
                  delete pr.crop;
                  pr.frame = f;
                  const s = current(q).style;
                  if (s.photo === "none") s.photo = "right";
                });
              cancel();
            }}
          >
            确认裁剪
          </button>
        </div>
      </div>
    </div>
  );
}
