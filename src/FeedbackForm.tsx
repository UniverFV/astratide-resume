import { useState, useEffect, useRef } from "react";
import { diagnose } from "./diag";
import { useFile } from "./store";
import d from "./downloads.json";
function snapshot() {
  const nav = performance.getEntriesByType?.("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  const paint = performance.getEntriesByName?.(
    "first-contentful-paint",
    "paint",
  )[0];
  return {
    ...diagnose(useFile.getState().p),
    performanceMs: {
      ttfb: nav?.responseStart ? Math.round(nav.responseStart) : null,
      domReady: nav?.domContentLoadedEventEnd
        ? Math.round(nav.domContentLoadedEventEnd)
        : null,
      fcp: paint ? Math.round(paint.startTime) : null,
    },
  };
}
export default function Form({ close }: { close: () => void }) {
  const pending = useRef({ body: "", key: "" }),
    [sending, S] = useState(false),
    [preview, P] = useState("");
  const [id] = useState(() => Math.random().toString(36).slice(2, 10)),
    [info, I] = useState<ReturnType<typeof snapshot>>(),
    [topic, T] = useState("未分类"),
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
  const [online, setOnline] = useState(navigator.onLine),
    [done, success] = useState(""),
    [expanded, toggle] = useState(false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const production =
    import.meta.env.PROD &&
    location.origin === "https://univerfv.github.io" &&
    location.pathname.startsWith("/astratide-resume/");
  const available =
    online &&
    (production ||
      (import.meta.env.DEV && location.origin === "http://127.0.0.1:5173"));
  const build = production ? d.version : "v100-local";
  const payload = JSON.stringify(
    {
      version: d.version,
      build,
      topic,
      notes,
      diagnostics: info,
    },
    null,
    2,
  );
  async function submit() {
    if (sending || !available || preview !== payload) return;
    S(true);
    M("");
    try {
      if (pending.current.body !== payload)
        pending.current = { body: payload, key: crypto.randomUUID() };
      const r = await fetch(
        production
          ? "https://astratide-feedback.3021756532.workers.dev/feedback"
          : "/feedback",
        {
          method: "POST",
          credentials: "omit",
          redirect: "error",
          referrerPolicy: "no-referrer",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...JSON.parse(payload),
            key: pending.current.key,
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!r.ok) throw Error();
      const { ref } = await r.json();
      if (!/^AR-[a-f0-9]{16}$/.test(ref)) throw Error();
      success(ref);
    } catch {
      M("暂时无法确认提交，内容已保留。可以重试，也可以复制或分享。");
      toggle(true);
      P("");
    } finally {
      S(false);
    }
  }
  if (done)
    return (
      <div className="quick">
        <h2>感谢你的反馈！</h2>
        <p>你的每一条建议，都能帮助星汐变得更好。</p>
        <p role="status">反馈编号 {done}</p>
        <button className="primary" onClick={close}>
          完成
        </button>
      </div>
    );
  return (
    <div className="quick">
      <button
        className="btn"
        aria-label="关闭反馈"
        style={{ float: "right" }}
        onClick={close}
      >
        ×
      </button>
      <h2>遇到问题了？</h2>
      <p>欢迎告诉我们，帮助星汐变得更好。</p>
      <fieldset disabled={sending}>
        <textarea
          aria-label="问题描述"
          placeholder="遇到了什么问题？或者有什么想改进的地方？"
          rows={4}
          maxLength={2000}
          value={fields[0]}
          onChange={(e) => F([e.target.value, ...fields.slice(1)])}
        />
        <label>
          添加截图（选填）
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
                  (!/^image\/(png|jpeg|webp)$/.test(f.type) ||
                    f.size >= 8000000)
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
            onChange={(e) => I(e.target.checked ? snapshot() : undefined)}
          />{" "}
          附带设备及运行信息 <small>帮助我们定位问题，不包含简历正文。</small>
        </label>

        {file && (
          <a href={file} download="screenshot">
            保存本地截图
          </a>
        )}
        <p>请遮挡姓名、电话和履历。截图仅供本地分享，不会上传。</p>
        <details open={expanded} onToggle={(e) => toggle(e.currentTarget.open)}>
          <summary>更多反馈选项</summary>
          <select
            aria-label="问题分类"
            value={topic}
            onChange={(e) => T(e.target.value)}
          >
            {[
              "未分类",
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

          {labels.map(
            (l, i) =>
              i > 0 && (
                <textarea
                  key={l}
                  placeholder={l}
                  maxLength={2000}
                  value={fields[i]}
                  onChange={(e) =>
                    F(fields.map((v, j) => (i === j ? e.target.value : v)))
                  }
                />
              ),
          )}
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
              className="btn"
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
          <small>GitHub Issue 公开可见，请先脱敏。</small>
        </details>
      </fieldset>
      <p role="status">{msg}</p>
      {available ? (
        <>
          <small>
            {production
              ? "确认后仅发送所示反馈，供维护者排查。保存 180 天，管理员可提前删除。截图不上传。"
              : "仅本机测试，数据可能跨重启保留。提交前可核对内容。"}
          </small>
          {preview === payload ? (
            <>
              <section aria-label="提交内容" className="confirm">
                <strong>请确认以下内容</strong>
                <p>
                  {topic} · {d.version} · {build}
                </p>
                {Object.entries(notes).map(([label, value]) => (
                  <p key={label}>
                    {label}：{value}
                  </p>
                ))}
                {info ? (
                  <details>
                    <summary>查看随附的设备及运行信息</summary>
                    {JSON.stringify(info, null, 2)}
                  </details>
                ) : (
                  <p>不附带设备及运行信息</p>
                )}
              </section>
              <button className="primary" disabled={sending} onClick={submit}>
                {sending ? "正在提交…" : "确认提交"}
              </button>
            </>
          ) : (
            <button
              className="primary"
              disabled={!fields[0].trim()}
              onClick={() => P(payload)}
            >
              提交反馈
            </button>
          )}
        </>
      ) : (
        <button className="btn" onClick={() => toggle(true)}>
          使用本地复制、导出或分享
        </button>
      )}
    </div>
  );
}
