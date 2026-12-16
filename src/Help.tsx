import { useState, useRef, lazy, Suspense } from "react";
const Form = lazy(() => import("./FeedbackForm"));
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
        {open && (
          <Suspense fallback={<span>正在加载反馈表…</span>}>
            <Form close={() => ref.current?.close()} />
            <details>
              <summary>推荐使用环境与浏览器兼容性</summary>
              <p>
                电脑优先使用最新版 Chrome 或
                Edge。平板适合常规编辑，手机适合查看和小改。Firefox
                仅有限测试，Safari
                及其他浏览器需按设备验证。复杂编辑请避免应用内置浏览器。
              </p>
              <p>
                显示异常时打开资源管理，重新检测、重新布局或开启兼容模式。导入请用
                DOCX 或可复制文字的
                PDF，加载失败可重试。打印无响应请检查浏览器打印权限，在电脑选择
                A4、另存为 PDF。
              </p>
              <p>
                浏览器、配置文件、协议、域名或端口改变时，本地数据不会自动迁移。先导出
                JSON，在新环境恢复并核对。
              </p>
            </details>
          </Suspense>
        )}
      </dialog>
    </>
  );
}
