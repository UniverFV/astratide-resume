![Astratide Resume](public/brand/banner.svg)

<!-- downloads -->
## 开始使用 · v1.0.0 (Stable)

[![在线使用](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%BF%E7%94%A8-315FB0?style=for-the-badge)](https://univerfv.github.io/astratide-resume/) [![Windows 便携版](https://img.shields.io/badge/Windows%20%E4%BE%BF%E6%90%BA%E7%89%88-1B2A57?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-windows-x64.zip) [![开发者源码](https://img.shields.io/badge/%E5%BC%80%E5%8F%91%E8%80%85%E6%BA%90%E7%A0%81-6554AE?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-source.zip)

|版本|适合人群|使用方式|大小|入口|
|---|---|---|---|---|
|**在线网页版 · 推荐**|日常使用|浏览器打开，无需安装|—|[立即使用](https://univerfv.github.io/astratide-resume/)|
|Windows x64|离线使用|解压后双击 Astratide.exe|—|[下载便携版 ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-windows-x64.zip)|
|开发者源码|二次开发|Node 26 · `npm ci` → `npm run dev`|—|[下载源码 ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-source.zip)|

[静态网页部署包 (ZIP)](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/astratide-resume-v1.0.0-web.zip) · [全部历史版本](https://github.com/UniverFV/astratide-resume/releases) · [SHA-256 校验文件](https://github.com/UniverFV/astratide-resume/releases/download/v1.0.0/SHA256SUMS.txt)
<!-- /downloads -->

# 星汐简历制作器 · Astratide Resume
[English](README.en.md) · [使用指南](GUIDE.md)

**让每一份简历，都拥有属于自己的模样。** 导入已有 Word 或 PDF 继续修改，或者从用途引导、空白页开始。无需注册。以下展示本地开发构建，手机和平板采用浏览器模拟。

![桌面、平板和手机编辑界面](docs/media/devices.webp)

## 从合适的版式开始
八款内置模板覆盖科研学术、技术工程、双栏设计等场景。也可以把自己的排版保存为个人模板，复用时不带原文和照片。

![模板库](docs/media/library.webp)

| 导入方式 | 适用场景与结果 |
|---|---|
| 完整简历 | 继续修改已有简历。保留内容与设计，保存前对照原件校对。 |
| 仅模板 | 借用版式。模板不保留个人内容，新建后留空属于正常状态。 |
| 仅内容 | 给经历换风格。使用已有模板重新排版。 |

![DOCX 原件对照](docs/media/review.webp)

## 在不同设备上编辑和导出
选中姓名、日期或标题即可调字体、字号和颜色。选中文字优先于字段、模块和全局默认值，清除覆盖即可恢复继承。拖动字段可吸附至对齐位置。照片取景与位置分别调整。支持 A4 自动分页、适配一页和浏览器免费打印为文本 PDF。

[手机编辑](docs/media/phone.webp) · [平板编辑](docs/media/tablet.webp) · [桌面编辑](docs/media/studio.webp)

界面支持浅色、深色和跟随系统，文档保留自身配色。预览显示异常时可在资源管理中尝试兼容模式。

![深浅主题对照](docs/media/themes.webp)

## 离线与隐私
现有 Windows x64 便携版解压后双击 Astratide.exe，使用系统 .NET Framework 4.x，启动器未签名，固定端口 48151。支持安装的浏览器可通过菜单安装应用。在资源管理中准备离线使用，完成后再断网。浏览器也可能清理缓存。

网页需要加载应用资源，文档和照片在本机处理，不自动上传简历或进行行为统计。IndexedDB 按浏览器和站点来源隔离。换站或清除站点数据前请导出未加密 JSON 备份并妥善保管。旧程序可能无法读取新备份。

[帮助与反馈](docs/media/feedback.webp) 支持复制、导出和分享。v1.0.0 主站的在线反馈需要先核对内容再确认。诊断自愿附带，截图不上传。反馈用于排查问题，保存 180 天后按日清理，管理员可提前删除。请勿填写个人资料。

[快捷反馈窗口实图](docs/media/quick-feedback.webp)（本地开发版，手机视口模拟）。写一句话即可，分类和设备信息均可跳过。截图只在本地预览或保存。

## 本地开发

Node.js 26 · npm 11

```sh
npm ci
npm run dev
npm test
npm run build
```

```mermaid
flowchart LR
  DOCX --> Review
  PDF.js --> Review
  Review --> Editor[React + TypeScript + Tiptap]
  Editor <--> IndexedDB
  Editor --> Print[A4 PDF]
  Vite --> UI[Tailwind CSS + React]
  UI --> Editor
  SW[Service Worker] --> Cache[Static assets]
  Consent[Confirmed feedback] --> Worker[Independent Worker]
  Worker --> D1
  Admin[Authenticated admin] --> Worker
```
通过 HTTPS 托管 dist。简历编辑无需配置 Cloudflare。[反馈后端测试说明](backend/feedback/README.md)。

## 限制与参与
支持 DOCX 和文本 PDF，复杂布局需校对。无扫描件 OCR，不保证所有 ATS 阅读顺序。

### 推荐使用环境与浏览器兼容性

完整编辑、文档导入和 PDF 导出推荐电脑上的最新版 Chrome 或 Edge。桌面 Chrome 已完成主要自动化测试，Edge、Firefox 仅部分验证。平板适合常规编辑，手机适合查看和小改。响应式截图来自浏览器模拟，Safari、移动设备、国产及其他 Chromium 浏览器仍需逐项验证。避免用旧浏览器、缺少关键 Web API 的环境或微信、QQ 内置浏览器处理复杂文档。切换前先导出 JSON 备份。

[参与贡献](CONTRIBUTING.md) · [安全报告](SECURITY.md) · [为项目点亮 Star](https://github.com/UniverFV/astratide-resume) · [MIT](LICENSE) · [第三方声明](THIRD_PARTY.md)

## 样例与非官方项目声明

本项目为个人独立开发的免费开源工具，与米哈游（miHoYo）、HoYoverse 及相关游戏项目不存在官方合作、授权或背书关系。

部分简历样例借用了《原神》《崩坏：星穹铁道》《崩坏3》《绝区零》中的角色姓名及世界观元素。相关教育背景、专业技能及职业经历均为原创虚构内容，仅用于模板展示与简历写作参考。

若有 OOC，在此致歉，敬请谅解。

© 米哈游版权所有。相关游戏角色及世界观元素所涉及的知识产权归相应权利方所有。

本项目的 MIT 许可证适用于本项目有权授权的原创软件代码，不包含第三方知识产权的再授权。

如相关权利方对样例内容存在异议，欢迎通过[项目反馈](https://github.com/UniverFV/astratide-resume/issues)联系项目维护者，我们将及时处理。请勿公开提交个人资料。
