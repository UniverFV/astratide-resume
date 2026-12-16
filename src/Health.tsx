import { useState, useEffect } from "react";
import { geometry, record, resources, pref, remember } from "./diag";
import { useFile } from "./store";
import { Help } from "./Help";
import { watch } from "./Fit";
import { catalog } from "./core/catalog";
const root = document.documentElement;
root.dataset.compat = String(
  pref("compat") === "true" || !window.ResizeObserver,
);
const emit = (type: string) => window.dispatchEvent(new Event(type));
function repair() {
  record("repair");
  emit("measure-paper");
  document
    .querySelectorAll(".paper")
    .forEach((n) => n.dispatchEvent(new Event("repaginate")));
  emit("retry-view");
}
export function Health() {
  const [compat, C] = useState(root.dataset.compat === "true"),
    [imgs, I] = useState("待检测"),
    [view, V] = useState("待检测");
  async function inspect() {
    I("检测中");
    const clipped = () =>
      [...document.querySelectorAll<HTMLElement>(".thumb")].some(
        (t) =>
          t.offsetWidth &&
          t.firstElementChild &&
          t.firstElementChild.getBoundingClientRect().width > t.clientWidth + 2,
      );
    V("等待图片");
    let timer = 0;
    try {
      await Promise.race([
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(reject, 30000);
        }),
        Promise.all(
          catalog.map(async (t) => {
            const img = new Image();
            img.src = "./previews/" + t.template.id + ".webp";
            if (img.decode) await img.decode();
            else
              await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
              });
          }),
        ),
      ]);
      I("正常");
      V(
        clipped()
          ? "横向裁切"
          : document.querySelector(".poster span")
            ? "页面缺图"
            : document.querySelector(".thumb")
              ? "已检测图片，请核对版式"
              : "待检测",
      );
    } catch {
      I("图片异常");
      V("请重试");
      record("missing");
    } finally {
      clearTimeout(timer);
    }
  }
  return (
    <details
      className="health"
      onToggle={(e) => {
        if (e.currentTarget.open) void inspect();
      }}
    >
      <summary>模板显示诊断</summary>
      <p>
        程序资源 · {resources["核心编辑器"]} / CSS{" "}
        {getComputedStyle(root).getPropertyValue("--app-ready").trim() === "1"
          ? "正常"
          : "异常"}{" "}
        / 字体 {document.fonts?.status ?? "未知"}
        <br />
        模板数据 · {resources["模板预览"]}
        <br />
        预览图片 · {imgs}
        <br />
        预览渲染 · {view}
        {(!("indexedDB" in window) ||
          typeof Worker === "undefined" ||
          typeof window.print !== "function") && (
          <p>
            部分存储、导入或打印能力不可用。请先备份，再尝试最新版 Chrome 或
            Microsoft Edge。
          </p>
        )}
        <br />
        本地存储 · {resources["本地数据库"]}
        <br />
        兼容性 ·{" "}
        {window.ResizeObserver && CSS.supports("zoom:1")
          ? "支持主要特性"
          : "有限支持"}
      </p>
      <label>
        <input
          type="checkbox"
          checked={compat}
          onChange={(e) => {
            const v = e.target.checked;
            C(v);
            remember("compat", String(v));
            root.dataset.compat = String(v);
            emit("compat");
            repair();
          }}
        />{" "}
        兼容模式 · 补充周期测量，减少动画
      </label>
      <div className="ways">
        <button className="btn" onClick={inspect}>
          重新检测图片
        </button>
        <button
          className="btn"
          onClick={() => {
            emit("reload-posters");
            void inspect();
          }}
        >
          重新加载缺失资源
        </button>
        <button className="btn" onClick={repair}>
          重算尺寸、预览与分页
        </button>
        <Help label="生成诊断报告 / 反馈" />
      </div>
      <p>
        若版本缓存异常，请先保存并备份。浏览器强制反色时请关闭该站点的强制深色选项。
      </p>
      <button
        className="btn"
        onClick={() => {
          if (
            !useFile.getState().p &&
            confirm("确认已备份，刷新应用并重新检测？")
          )
            location.reload();
        }}
      >
        安全刷新
      </button>
    </details>
  );
}
export function Monitor() {
  const p = useFile((s) => s.p),
    [bad, B] = useState("");
  useEffect(() => {
    if (!p) return;
    const paper = document.querySelector<HTMLElement>(".stage .paper");
    if (!paper) return;
    let fixed = false,
      t = 0;
    function check() {
      const g = geometry(p);
      if (!g) return;
      const reason = g.expected.some((x, i) => x !== g.actual[i])
        ? "模块或字段未完整显示"
        : g.zero || g.overflow
          ? "尺寸或内容溢出"
          : g.missing
            ? "图片未加载"
            : g.unsafe
              ? "分页需要调整"
              : "";
      if (reason && !fixed) {
        fixed = true;
        record("render");
        repair();
        queue();
        return;
      }
      B(reason);
    }
    function queue() {
      clearTimeout(t);
      t = window.setTimeout(check, 300);
    }
    const stop = watch([paper], queue);
    queue();
    return () => {
      clearTimeout(t);
      stop();
    };
  }, [p]);
  return bad ? (
    <div className="warn" role="alert">
      {bad} 建议使用最新版 Chrome 或 Microsoft Edge。切换浏览器前，请先导出 JSON
      备份。<button onClick={repair}>重新布局</button>
      <Help />
    </div>
  ) : null;
}
