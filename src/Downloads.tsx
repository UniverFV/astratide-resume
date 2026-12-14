import { useRef } from "react";
import {
  Download,
  Globe,
  Monitor,
  CodeXml,
  ArrowUpRight,
  X,
  History,
} from "lucide-react";
import d from "./downloads.json";
import "./downloads.css";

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
                Astratide Resume　{d.version} · {d.channel}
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
