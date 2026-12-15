![Astratide Resume](public/brand/banner.svg)

<!-- downloads -->
## 开始使用 · v0.9.0-beta.3 (Beta)

[![在线使用](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%BF%E7%94%A8-315FB0?style=for-the-badge)](https://univerfv.github.io/astratide-resume/) [![Windows 便携版](https://img.shields.io/badge/Windows%20%E4%BE%BF%E6%90%BA%E7%89%88-1B2A57?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-windows-x64.zip) [![开发者源码](https://img.shields.io/badge/%E5%BC%80%E5%8F%91%E8%80%85%E6%BA%90%E7%A0%81-6554AE?style=for-the-badge)](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-source.zip)

|版本|适合人群|使用方式|大小|入口|
|---|---|---|---|---|
|**在线网页版 · 推荐**|日常使用|浏览器打开，无需安装|—|[立即使用](https://univerfv.github.io/astratide-resume/)|
|Windows x64|离线使用|解压后双击 Astratide.exe|5.87 MiB|[下载便携版 ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-windows-x64.zip)|
|开发者源码|二次开发|Node 26 · `npm ci` → `npm run dev`|3.70 MiB|[下载源码 ZIP](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-source.zip)|

[静态网页部署包 (2.39 MiB)](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/astratide-resume-v0.9.0-beta.3-web.zip) · [全部历史版本](https://github.com/UniverFV/astratide-resume/releases) · [SHA-256 校验文件](https://github.com/UniverFV/astratide-resume/releases/download/v0.9.0-beta.3/SHA256SUMS.txt)
<!-- /downloads -->

**Beta.3** · 支持多端布局、引导创建、资源管理与字段格式调整。手机采用视口模拟验证。降级请保留旧版备份，旧程序可能无法读取新增样式。

# 星汐简历制作器 · Astratide Resume

[English](README.en.md) · [使用指南](GUIDE.md) · [参与开发](CONTRIBUTING.md) · [安全说明](SECURITY.md)

**从文档到简历，自由编辑，轻松重建。** 无需账户。可从空白、个人模板或八款内置模板开始，也可以导入已有文件。

![我的简历](docs/media/home.png)

## 选择版式

![八套真实示例](docs/media/templates.png)

经典求职、科研学术、技术工程、现代双栏、极简英文、商务专业、应届毕业生、创意设计。点击样稿会创建独立副本，请替换虚构资料。切换模板保留正文。可将自己的布局另存为个人模板。

## 导入和编辑

选择 DOCX 或有文字层的 PDF。可导入完整简历、仅模板或仅内容。对照原件检查文字、日期、列和照片，再保存。生成的是可编辑初稿。旧 DOC、扫描件 OCR、受保护文件不支持。复杂表格、弱标题和缺失字体会影响识别与换行。请勿假定所有招聘系统会以相同顺序读取双栏。

![导入校对](docs/media/import.png)

左侧管理模块、经历和字段，中间直接编辑 A4，右侧调整样式。可裁剪照片、拖动字段吸附到行、撤销编辑。默认自动分页，单页可自动适配，请检查字号。用应用导出按钮打印为文本 PDF。

![编辑器](docs/media/editor.png)
![页面模式](docs/media/pages.png)

## 启动与数据

- Windows x64 便携版完整解压后双击 Astratide.exe。需要系统 .NET Framework 4.x 和浏览器，无需 Node。关闭控制台停止。固定地址 http://127.0.0.1:48151/ 。
- 在线版用浏览器打开站点。应用及按需模块需联网加载，未提供断网冷启动。推荐桌面 Chrome 或 Edge。Firefox 测试有限，Safari 未验证。
- 源码版使用 Node 26 和 npm 11，在项目根目录运行以下命令，访问 http://127.0.0.1:5173/ 。

```sh
npm ci
npm run dev
```

React、TypeScript、Vite、Tailwind、Tiptap、dnd-kit、Zustand、Zod、Dexie、PDF.js。文档在浏览器中处理，无默认上传、遥测或外部字体。数据保存在当前浏览器的 IndexedDB，切换浏览器、域名、协议或端口不能自动迁移。清除站点数据可能永久丢失记录。请定期下载未加密 JSON 备份并妥善保管。

未来重点是复杂版式、跨浏览器分页和输入法兼容。原创代码采用 [MIT](LICENSE)。感谢上述项目及 Lucide、DOMPurify 等，见[第三方声明](THIRD_PARTY.md)。

## 样例与非官方项目声明

本项目为个人独立开发的免费开源工具，与米哈游（miHoYo）、HoYoverse 及相关游戏项目不存在官方合作、授权或背书关系。

部分简历样例借用了《原神》《崩坏：星穹铁道》《崩坏3》《绝区零》中的角色姓名及世界观元素。相关教育背景、专业技能及职业经历均为原创虚构内容，仅用于模板展示与简历写作参考。

若有 OOC，在此致歉，敬请谅解。

© 米哈游版权所有。相关游戏角色及世界观元素所涉及的知识产权归相应权利方所有。

本项目的 MIT 许可证适用于本项目有权授权的原创软件代码，不包含第三方知识产权的再授权。

如相关权利方对样例内容存在异议，欢迎通过[项目反馈](https://github.com/UniverFV/astratide-resume/issues)联系项目维护者，我们将及时处理。请勿公开提交个人资料。
