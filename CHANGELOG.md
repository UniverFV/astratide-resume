# 更新记录

## v1.0.0 · Stable

编辑器按需加载，多分辨率模板预览，分批读取简历。新增 PWA 离线准备及安全更新、在线反馈与独立管理中心。

补充推荐浏览器和设备、导入模式与换浏览器备份提示。主站反馈提交需主动确认，独立服务按 180 天保留策略处理，截图不上传。

## v0.9.0 · 浏览器兼容性与稳定性优化

- 八款内置 WebP 预览，动态 A4 缩放、模板检查、兼容模式与恢复操作。
- 浅色、深色与系统主题，简历配色独立。
- 本地帮助与反馈，可选诊断及 Issue 预填，需主动分享。移动端真机验证持续进行。


## v0.9.0-beta.3 · 多端适配与编辑体验优化

- **手机与平板** 支持响应式首页、模板展示、抽屉面板、底部操作栏、独立字段编辑和分标签导入校对。
- **局部格式** 全局、模块、字段、正文选区逐级继承。可单独设置姓名、模块及经历标题、日期、地址等字段，并可清除覆盖恢复继承。
- **资源管理** 新增自动和手动模式、单项或全部加载、状态检测与重试。打开模板前验证结构及本地数据库，改善弱网提示。
- **引导式创建** 求职、实习、保研、学术和自定义五种用途提供模块建议和字段提示，保留完全空白创建。
- **品牌与开源** 品牌改为中英文双行显示。首页和下载窗口可直达 [GitHub 项目](https://github.com/UniverFV/astratide-resume)。欢迎点亮 Star！

### 使用与兼容

保留 Beta.1、Beta.2 简历、个人模板、旧版 JSON 恢复及原有识别、分页与 PDF 导出功能。升级前请备份。新版 JSON 含扩展样式，旧程序可能无法读取，降级时请使用原版备份。不同浏览器和站点来源的数据隔离。

本版为公开测试版。手机布局使用浏览器模拟验证，真机键盘、触控和打印效果依系统而异。个别模板空白反馈未稳定复现，保留检测及重试。复杂文档仍需校对，不含 OCR。Windows 启动器未签名，请核对 SHA-256。备份未加密，提交反馈前请脱敏。

## v0.9.0-beta.2 · 文档识别与使用体验优化

### 文档识别
- 重组 PDF 日期片段，改善中英文年月日、区间及经历和荣誉的日期关联。修复部分右对齐日期被误判为独立侧栏的问题。
- 改善姓名、头像和多行页首布局，区分标题、正文、列表与局部加粗，优化条目间距和空白占位。

### 使用体验
- 首次导入提示资源加载，分阶段展示文档解析、布局分析与重建进度。支持取消和失败重试。
- 首页新增统一下载入口，提供在线、Windows x64 便携版、开发者源码及静态部署选项。

### 升级说明
保留现有简历和个人模板。已保存的旧识别稿不会自动修改，需要使用新算法时请重新导入原件。复杂文档仍需人工校对，扫描件不支持 OCR。请定期备份，备份未加密。Windows 启动器未签名，请核对 SHA-256。反馈问题时请先脱敏。

### English
This public beta improves date range recognition, right-aligned dates, column detection and matching dates to projects and awards. It also improves portrait selection, header alignment, lists, partial bold text and spacing. Import now shows loading and processing stages with cancellation and retry. The new download menu brings all editions together.

Existing resumes and personal templates remain available. Reimport the original file to apply the new recognition rules. Complex layouts may still need review. Scanned documents require OCR, which is not included. Backups are unencrypted. Verify the SHA-256 checksums before using the unsigned Windows launcher.

## v0.9.0-beta.1 · 首次公开测试版

首次测试版包含八套模板、九份虚构履历、DOCX 与文本 PDF 初稿校对、个人模板、字段吸附、照片裁剪、A4 分页及本地备份。新增星轨潮汐品牌、Windows 回环启动器和相对路径部署验证。调整短色块侧栏识别和刷新恢复时机。保留 jianye-v2 与 jianye-backup。

## v1.0.0 · 开发预览

首页及编辑器按需加载、多尺寸卡片、分批读取、离线资源准备及更新提示、导入模式解释与本地反馈服务测试。未部署。
