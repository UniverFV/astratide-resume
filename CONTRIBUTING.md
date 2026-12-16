# 参与开发

Node 26、npm 11。根目录执行 npm ci、npm run dev。npm test 运行当前分发范围的检查，npm run build 生成 dist 和依赖声明。公开源码含 npm run unit 的六项独立契约测试。维护工程另有本机 Chrome、Python 及历史实验夹具驱动的完整回归，未分发这些资料。变更请提供合成复现步骤，勿提交私人文档。

- src/core 管理版本化数据、映射和模板，src/import 从本地文件提取文字、边界、图片与样式，生成 DocumentIR，通过列和标题候选重建初稿。校对后内容与样式分别保存。短栏、同行标签及复杂字体需要复核。
- 新模板在 src/core/catalog.ts 注册独立标识及布局规则，更新 sources.json 和 examples.ts。禁止把人物信息写入样式。共用 Sheet 与分页逻辑。验证切换不改正文、无头像和长文打印。
- public/brand 为原创资产。scripts/notices.mjs 汇总许可证。Windows 启动器可用 .NET Framework 4.x csc /platform:x64 /codepage:65001 编译 scripts/windows/Astratide.cs，输出 Astratide.exe，与复制自 dist 的 web 文件夹并列。勿将任何其他文件放入 web。
- 静态部署只使用 dist，站点目录以斜杠结尾。手动工作流须经维护者确认权利及站点权限后使用。子路径不隔离同源存储，请优先选择独立来源。

## v1.0.0 · 开发预览

开发分支使用 node scripts/sizes.mjs 生成多尺寸图，npm run build 生成静态缓存清单。测试数据库、反馈导出和凭据不得提交。后端见 [隔离测试说明](backend/feedback/README.md)。
