import { lazy, Suspense, type ReactNode } from "react";
import { create } from "zustand";
const Review = lazy(() => import("./Review"));
const showing = create(() => false);
export function ImportButton({ close }: { close?: () => void }) {
  return (
    <button
      className="btn"
      onClick={() => {
        close?.();
        showing.setState(true);
      }}
    >
      导入 Word / PDF
    </button>
  );
}
export function ImportHost({ children }: { children: ReactNode }) {
  return showing() ? (
    <Suspense fallback="正在加载本地导入工具…">
      <Review close={() => showing.setState(false)} />
    </Suspense>
  ) : (
    children
  );
}
