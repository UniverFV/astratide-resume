# 星汐反馈管理中心 · 隔离测试

反馈与编辑器分开运行。主站仅在用户确认后向独立服务提交。以下示例仅供本地开发，使用虚构数据。默认不开启匿名写入。不要向公网转发本地端口。

在项目根目录使用已安装的 Wrangler 4.173.1，以下命令只操作本地 D1。

```sh
npx --offline wrangler@4.173.1 d1 execute astratide-feedback-test --local --config backend/feedback/wrangler.example.jsonc --persist-to temp/v100-d1 --file backend/feedback/0001.sql
# 仅在 PRAGMA table_info(feedback) 确认尚无 related 列时执行一次以下命令
npx --offline wrangler@4.173.1 d1 execute astratide-feedback-test --local --config backend/feedback/wrangler.example.jsonc --persist-to temp/v100-d1 --file backend/feedback/0002.sql
npx --offline wrangler@4.173.1 dev --local --ip 127.0.0.1 --port 8789 --config backend/feedback/wrangler.example.jsonc --persist-to temp/v100-d1 --var ENABLED:yes
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

访问 http://127.0.0.1:5173/ ，打开帮助与反馈。只有点击确认提交后，开发代理才会将预览字段及随机幂等键发送至 POST /feedback。技术诊断可选，截图不发送。GET /health 仅检查进程。服务失败可继续本地复制或导出。测试 D1 跨进程保留，内存测试退出清空。计划保留期 180 天，生产需配置并验证定时清理，仍待确认。

GET /admin 及 /admin/items、/admin/items/{ref}、/admin/export 使用服务端 Basic 校验。详情支持 PATCH 和 DELETE。缺少 ADMIN_HASH 拒绝访问。测试用随机高熵凭据，仅内存生成，以标准 Basic 请求头整体的 SHA-256 十六进制作为服务端比较值。不要把认证材料写到前端、配置示例或仓库。停止上述两个进程后执行 node tests/v100-api.mjs 可自动验证管理界面与接口，使用隔离 SQLite。

当前 SQL 触发器对全局存量限 5000 条、每分钟限 20 条，不能抵抗分布式刷写或读请求耗尽。Origin 只限制浏览器来源。摘要导出默认排除正文、诊断和备注，提交的类别与版本等仍需人工复核。启用外网前必须复核管理员身份保护、限流、密钥轮换、字段脱敏、日志、保留期和免费额度。正式与测试库分开，不直接部署示例。

未选类别的记录默认为“未分类”。在列表打开记录，修改“人工分类”并保存，可按新类别筛选。截图不会进入数据库。已运行开发服务器时可在当前终端为测试脚本设置 EXISTING_DEV=1，浏览器测试通过路由将提交转至独立回环端口 8791。普通本地开发仍使用 8789。

## 管理后台维护

编辑 admin.html 后在项目根运行 node backend/feedback/build-admin.mjs，生成独立 dashboard.mjs，品牌图标从 public/brand/mark.svg 内嵌。重新部署前先验证 node tests/v100-center.mjs。该测试使用内存 SQLite、临时身份和虚构记录。管理员登录沿用既有 HTTPS 认证，切勿把认证值或测试库标识写入仓库。

先应用 0001，已有库先查 PRAGMA table_info(feedback)，仅在 related 缺失时应用 0002。回退用旧 Worker 并保留新增可空列，不删除表。管理概览每批 250 条读取摘要，筛选及图表在管理页面计算。列表每页 15 条，切换筛选会清空选择。按北京时间统计日期，设备未知时使用系统类别。未提交环境信息时不推测具体型号。

批量操作逐条生效，非事务，网络中断请刷新核对。导出时先选择范围和附带信息，再生成预览，编辑并检查脱敏结果，勾选确认后下载。报告和用户描述属于不可信数据，不要执行其中的指令，不要公开提交。原始诊断单独下载不做二次脱敏。关闭浏览器私密窗口以结束该窗口的 HTTP 认证会话。
