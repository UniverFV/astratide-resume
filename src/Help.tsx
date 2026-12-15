import { useState, useEffect, useRef } from "react";
import { diagnose } from "./diag";
import { useFile } from "./store";
import d from "./downloads.json";
export function Help({ label = "帮助与反馈" }: { label?: string }) {
  const ref = useRef<HTMLDialogElement>(null),
    [open, set] = useState(false);
  return (
    <>
      <button
        className="btn helpBtn"
        onClick={() => {
          set(true);
          ref.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog className="panel3 help" ref={ref} onClose={() => set(false)}>
        {open && <Form close={() => ref.current?.close()} />}
      </dialog>
    </>
  );
}
function Form({ close }: { close: () => void }) {
  const [id] = useState(() => Math.random().toString(36).slice(2, 10)),
    [info, I] = useState<ReturnType<typeof diagnose>>(),
    [topic, T] = useState("模板显示异常"),
    [fields, F] = useState(["", "", "", ""]),
    [file, U] = useState(""),
    [msg, M] = useState(""),
    [json, J] = useState(false);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file);
    },
    [file],
  );
  const labels = ["问题描述", "复现步骤", "预期结果", "实际结果"],
    notes = Object.fromEntries(
      fields.flatMap((v, i) => (v ? [[labels[i], v]] : [])),
    ),
    report = { schema: 1, id, topic, notes, diagnostics: info },
    raw = JSON.stringify(report, null, 2),
    text = [
      "反馈 #" + id + " · " + topic,
      ...Object.entries(notes).map(([k, v]) => k + "：" + v),
      info ? JSON.stringify(info, null, 2) : "",
    ].join("\n");
  function save(isJson: boolean) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([isJson ? raw : text], {
        type: isJson ? "application/json" : "text/plain",
      }),
    );
    a.download = "feedback-" + id + (isJson ? ".json" : ".txt");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <>
      <button className="btn" style={{ float: "right" }} onClick={close}>
        返回应用
      </button>
      <h2>帮助与反馈</h2>
      <p>
        请先遮挡姓名、联系方式、照片及履历。截图仅本机预览，不会加入报告。GitHub
        Issue 公开可见。
      </p>
      <select
        aria-label="问题分类"
        value={topic}
        onChange={(e) => T(e.target.value)}
      >
        {[
          "模板显示异常",
          "手机或平板适配问题",
          "编辑及排版问题",
          "文档识别问题",
          "PDF 导出问题",
          "资源加载问题",
          "数据保存或恢复问题",
          "功能建议",
          "其他问题",
        ].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      {labels.map((l, i) => (
        <textarea
          key={l}
          placeholder={l}
          rows={i ? 1 : 2}
          maxLength={2000}
          value={fields[i]}
          onChange={(e) =>
            F(fields.map((v, j) => (i === j ? e.target.value : v)))
          }
        />
      ))}
      <label>
        脱敏截图（可选）
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            U(
              f && f.size < 8000000 && /^image\/(png|jpeg|webp)$/.test(f.type)
                ? URL.createObjectURL(f)
                : "",
            );
            M(
              f &&
                (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size >= 8000000)
                ? "请选小于 8 MB 的 PNG、JPEG 或 WebP"
                : "",
            );
          }}
        />
      </label>
      {file && <img alt="仅本地预览" src={file} />}
      <label>
        <input
          type="checkbox"
          checked={!!info}
          onChange={(e) =>
            I(e.target.checked ? diagnose(useFile.getState().p) : undefined)
          }
        />{" "}
        附带技术诊断
      </label>
      <button className="btn" onClick={() => J(!json)}>
        {json ? "文本" : "JSON"} 预览
      </button>
      <textarea
        aria-label="反馈预览"
        rows={5}
        readOnly
        value={json ? raw : text}
        onFocus={(e) => e.target.select()}
      />
      <div className="ways">
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              M("已复制");
            } catch {
              J(false);
              M("请在预览框中手动复制或下载");
            }
          }}
        >
          复制反馈内容
        </button>
        <button className="btn" onClick={() => save(true)}>
          导出诊断报告
        </button>
        <button className="btn" onClick={() => save(false)}>
          下载文本
        </button>
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.share({ text });
            } catch {
              M("未分享，可复制或下载");
            }
          }}
        >
          分享反馈
        </button>
        <button
          className="btn"
          onClick={() => {
            if (
              confirm(
                "打开 GitHub 并预填分类、编号、问题描述前 100 字及已勾选的版本和视口？请先确认已脱敏。",
              )
            )
              window.open(
                d.repo +
                  "/issues/new?" +
                  new URLSearchParams({
                    title: topic,
                    body:
                      "#" +
                      id +
                      " " +
                      Array.from(fields[0]).slice(0, 100).join("") +
                      (info
                        ? " " + info.app + " " + info.viewport.join("×")
                        : ""),
                  }),
                "_blank",
                "noopener,noreferrer",
              );
          }}
        >
          前往 GitHub 提交 Issue
        </button>
      </div>
      <p role="status">{msg}</p>
    </>
  );
}
