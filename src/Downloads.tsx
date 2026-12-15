import { useRef } from "react";
import {
  Download,
  Globe,
  Monitor,
  CodeXml,
  ArrowUpRight,
  X,
  History,
  Star,
} from "lucide-react";
import d from "./downloads.json";
import "./downloads.css";

export function RepoLink({
  footer = false,
  plain = false,
}: {
  footer?: boolean;
  plain?: boolean;
}) {
  return (
    <a
      className={plain ? "repoPlain" : "repoStar"}
      href={d.repo}
      target="_blank"
      rel="noopener noreferrer"
    >
      {!footer && (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="currentColor"
          stroke="none"
        >
          <path d="M12 1a11 11 0 0 0-3.5 21.43c.55.1.75-.22.75-.54v-2.13c-3.07.66-3.72-1.3-3.72-1.3-.48-1.24-1.2-1.58-1.2-1.58-1-.68.08-.68.08-.68 1.12.09 1.7 1.15 1.7 1.15.98 1.68 2.58 1.2 3.2.92.1-.72.39-1.2.7-1.48-2.45-.28-5.03-1.23-5.03-5.46 0-1.2.43-2.2 1.14-2.97-.1-.28-.48-1.41.11-2.93 0 0 .94-.3 3.04 1.14a10.6 10.6 0 0 1 5.51 0c2.1-1.44 3.04-1.14 3.04-1.14.59 1.52.21 2.65.11 2.93.72.77 1.14 1.77 1.14 2.97 0 4.24-2.59 5.18-5.05 5.45.4.35.75 1.02.75 2.05v3.06c0 .32.2.64.76.54A11 11 0 0 0 12 1Z" />
        </svg>
      )}
      {plain ? "访问开源仓库" : footer ? "为项目点亮 Star" : "GitHub · Star"}
      {!plain && <Star aria-hidden="true" fill="currentColor" />}
    </a>
  );
}
export function Downloads() {
  const ref = useRef<HTMLDialogElement>(null);
  const here =
    location.origin === new URL(d.online).origin &&
    location.pathname === new URL(d.online).pathname;
  return (
    <>
      <button
        className="getApp"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        <Download />
        下载
      </button>
      <dialog
        className="editions"
        ref={ref}
        aria-labelledby="editionTitle"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <div className="editionHeading">
            <img width="40" src="./brand/mark.svg" alt="" />
            <div>
              <span>
                Astratide Resume　{d.version} ·{" "}
                {"Stable" === String(d.channel) ? "正式版" : d.channel}
              </span>
              <h2 id="editionTitle">选择使用方式</h2>
            </div>
            <button
              aria-label="关闭下载窗口"
              onClick={() => ref.current?.close()}
            >
              <X />
            </button>
          </div>
          <div className="editionList">
            <a
              href={d.online}
              target={here ? "_self" : "_blank"}
              rel="noopener noreferrer"
              onClick={(e) => {
                if (here) {
                  e.preventDefault();
                  ref.current?.close();
                }
              }}
            >
              <Globe />
              <div>
                <strong>
                  在线网页版 <em>推荐</em>
                </strong>
                <p>浏览器直接使用，无需下载安装</p>
              </div>
              <span>
                {here ? "继续使用" : "在线使用"} <ArrowUpRight />
              </span>
            </a>
            <a href={d.win.url} rel="noreferrer">
              <Monitor />
              <div>
                <strong>Windows x64 便携版</strong>
                <p>离线使用，解压后双击 Astratide.exe</p>
              </div>
              <span>
                <Download /> ZIP · {d.win.size}
              </span>
            </a>
            <a href={d.src.url} rel="noreferrer">
              <CodeXml />
              <div>
                <strong>开发者源码</strong>
                <p>适合二次开发和自行构建</p>
              </div>
              <span>
                <Download /> ZIP · {d.src.size}
              </span>
            </a>
          </div>
          <p>网页版与便携版的数据相互独立。切换前请先备份简历。</p>
          <div className="editionLinks">
            <RepoLink plain />
            <a href={d.all} target="_blank" rel="noreferrer">
              <History />
              全部发行版本
            </a>
            <details>
              <summary>高级下载</summary>
              <a href={d.web.url} rel="noreferrer">
                静态网页部署包 · {d.web.size}
              </a>
              <a href={d.sha} target="_blank" rel="noreferrer">
                SHA-256 校验文件
              </a>
            </details>
          </div>
        </div>
      </dialog>
    </>
  );
}
