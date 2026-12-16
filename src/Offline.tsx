import { useEffect, useState } from "react";
const supported =
  import.meta.env.PROD &&
  isSecureContext &&
  "serviceWorker" in navigator &&
  location.port !== "48151";
const notify = () => window.dispatchEvent(new Event("astratide-update"));
if (supported)
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./", updateViaCache: "none" })
      .then((r) => {
        if (r.waiting) notify();
        r.onupdatefound = () => {
          const worker = r.installing;
          if (worker)
            worker.onstatechange = () => {
              if (
                worker.state === "installed" &&
                navigator.serviceWorker.controller
              )
                notify();
            };
        };
      })
      .catch(() => {});
  });
export function UpdateNotice() {
  const [update, set] = useState(false);
  useEffect(() => {
    const show = () => set(true);
    window.addEventListener("astratide-update", show);
    return () => window.removeEventListener("astratide-update", show);
  }, []);
  return update ? (
    <p role="status">
      有新版本。请保存后关闭所有星汐标签页，再重新打开以更新。
    </p>
  ) : null;
}
export function Offline() {
  const [message, set] = useState("请先检查本机缓存。浏览器可能清理资源。"),
    [busy, B] = useState(false);
  async function run(action: string) {
    B(true);
    try {
      const r = await navigator.serviceWorker.getRegistration("./");
      if (!r?.active) throw Error();
      const c = new MessageChannel();
      set("正在处理应用资源…");
      const text = await new Promise<string>((resolve, reject) => {
        const timer = setTimeout(reject, 180000);
        c.port1.onmessage = (e) => {
          clearTimeout(timer);
          resolve(e.data);
        };
        r.active!.postMessage(action, [c.port2]);
      });
      set(text);
    } catch {
      set("离线服务未就绪，请稍后重试。");
    } finally {
      B(false);
    }
  }
  return supported ? (
    <section>
      <h3>离线使用</h3>
      <p role="status">{message}</p>
      <button disabled={busy} onClick={() => run("status")}>
        检查缓存
      </button>
      <button disabled={busy} onClick={() => run("prepare")}>
        准备离线使用（下载量依缓存而定）
      </button>
      <button
        disabled={busy}
        onClick={() =>
          confirm("仅清理应用资源，不删除简历。离线功能将不可用。") &&
          run("clear")
        }
      >
        清理应用资源缓存
      </button>
    </section>
  ) : null;
}
