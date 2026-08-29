# Feynman Gate 上线计划

## 产品信息

- 名称：Feynman Gate
- Repository：`https://github.com/yunyan-he/obsidian-feynman`
- 作者：Yunyan He
- License：MIT
- API 模式：用户自带 API Key（BYOK）

## 发布前检查

- [ ] 完善 README / README.zh-CN：安装、配置、隐私、API 费用说明
- [ ] 确认 OpenAI、DeepSeek、通义千问、OpenRouter、Moonshot、智谱、Ollama 预设可用
- [ ] 测试自定义 OpenAI-compatible endpoint
- [ ] 测试 API Key 缺失、接口错误、空响应、非法 JSON
- [ ] 在 Desktop 和 Mobile 各验证一次核心流程
- [ ] `npm run build` 成功
- [ ] 创建 GitHub Release，tag 与 manifest version 完全一致（首版建议 `1.0.0`）
- [ ] Release 附件包含 `main.js`、`manifest.json`、`styles.css`
- [ ] GitHub 仓库根目录包含 `README.md`、`README.zh-CN.md`、`LICENSE`、`manifest.json`

## 提交 Community Plugins

1. 先发布第一个公开 GitHub Release。
2. Fork `obsidianmd/obsidian-releases`。
3. 在 `community-plugins.json` 添加：

```json
{
  "id": "obsidian-feynman",
  "name": "Feynman Gate",
  "author": "Yunyan He",
  "description": "Turn long Markdown reading into output-first learning challenges with AI feedback.",
  "repo": "yunyan-he/obsidian-feynman"
}
```

4. 按官方 PR 模板确认测试版本、Release 文件、许可证、隐私和第三方代码归属。
5. 等待自动校验与人工审核；审核期间优先修复校验反馈，不频繁改变 plugin ID。

## 用户更新方式

- 开发阶段：`npm run dev` 继续同步到本地 Obsidian Vault。
- 生产构建：`npm run build` 只生成发布文件，不执行本地同步。
- 上架后：Obsidian 从 GitHub Release 获取版本，用户通过社区插件更新。

## 第一版商业策略

- 插件免费开源。
- 不内置作者 API Key，不承担用户模型调用费用。
- 用户自行选择服务商并承担 API 费用。
- 未来如提供官方托管 API，应作为独立服务增加鉴权、限流和计费，不放进插件代码。
