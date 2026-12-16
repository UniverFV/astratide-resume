import { Help } from "../Help";
import { manual, ready } from "../Resources";
import { useState, useEffect, type ReactNode } from "react";
import { create } from "zustand";

const showing = create(() => false);
export function ImportButton({ close }: { close?: () => void }) {
  return (
    <button
      onPointerEnter={() => window.dispatchEvent(new Event("import-intent"))}
      onFocus={() => window.dispatchEvent(new Event("import-intent"))}
      className="btn"
      onClick={() => {
        if (manual(3) && !confirm("加载导入工作台？只下载本应用的程序资源。"))
          return;
        close?.();
        showing.setState(true);
      }}
    >
      导入 Word / PDF
    </button>
  );
}
export function ImportHost({ children }: { children: ReactNode }) {
  return showing() ? <Loader /> : children;
}
function Loader() {
  const [attempt, retry] = useState(0);
  const [failed, fail] = useState(false);
  const [Review, set] = useState<typeof import("./Review").default>();
  const close = () => showing.setState(false);
  useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => {
      active = false;
      fail(true);
    }, 45000);
    const start = performance.now();
    ready(3)
      .then(() => import("./Review"))
      .then(
        (m) => {
          if (active) {
            performance.measure("import-component", { start });
            set(() => m.default);
          }
        },
        () => {
          if (active) fail(true);
        },
      )
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [attempt]);
  if (Review) return <Review close={close} />;
  return (
    <main className="wrap" style={{ paddingTop: "15vh", textAlign: "center" }}>
      <img
        src="./brand/mark.svg"
        width="68"
        alt=""
        style={{ margin: "auto" }}
      />
      <h1
        role="status"
        style={{ fontSize: 22, color: "#1b2a57", margin: "20px" }}
      >
        {failed ? "识别组件加载失败，请检查网络" : "加载识别组件…"}
      </h1>
      <p style={{ marginBottom: 20 }}>
        首次使用需要加载识别资源，耗时取决于网络状况。简历文件在本地处理，不会上传至服务器。
      </p>
      {failed && <Help />}
      {failed && (
        <>
          <button
            className="primary"
            onClick={() => {
              fail(false);
              retry(attempt + 1);
            }}
          >
            重试
          </button>
          <button onClick={() => location.reload()}>刷新页面</button>
        </>
      )}
      <button className="btn" onClick={close}>
        取消并返回
      </button>
    </main>
  );
}
