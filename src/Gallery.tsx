import { createPortal } from "react-dom";
import { useState, lazy, Suspense } from "react";
import type { Project } from "./core/model";
const Modal = lazy(() => import("./GalleryModal"));
type Props = { project?: Project; enter?: (p: Project) => void };
export function SampleNote() {
  return (
    <div className="sampleNote">
      部分简历样例采用游戏角色姓名及世界观元素，履历均为虚构，仅供模板展示与简历写作参考。若有
      OOC，敬请谅解。
    </div>
  );
}
export function Gallery(props: Props) {
  const [mode, set] = useState("");
  return (
    <>
      <button className="btn" onClick={() => set("browse")}>
        模板库
      </button>
      {props.project && <button onClick={() => set("save")}>另存为模板</button>}
      {mode &&
        createPortal(
          <Suspense fallback={<p role="status">正在加载模板库…</p>}>
            <Modal {...props} save={mode === "save"} close={() => set("")} />
          </Suspense>,
          document.body,
        )}
    </>
  );
}
