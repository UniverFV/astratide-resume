# 更新记录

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