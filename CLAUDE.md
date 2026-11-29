# Feynman Gate：Claude 项目接手说明与对话档案

> 最后整理：2026-11-28（Europe/Berlin）  
> 当前仓库：`/Users/aerin/Projects/Products/obsidian-feynman`  
> GitHub：`https://github.com/yunyan-he/obsidian-feynman`  
> Obsidian 社区页：`https://community.obsidian.md/plugins/feynman-gate`

## 0. 给接手 AI 的说明

这是本项目的首要上下文文件。开始工作前先完整阅读本文件，再按任务需要查看代码和 `doc/`。不要仅凭旧聊天中的完成声明判断当前状态；代码、Git 和社区页面才是可变化事实的最终证据。

本文件同时承担三种用途：

1. 记录用户为什么做这个产品，以及用户真正看重什么。
2. 记录双方讨论、纠错、取舍和已经发生的开发工作。
3. 保存截至 2026-11-28 能检索到的本项目用户原话，避免后续 AI 只看到结论而丢失语境。

## 1. 用户与产品的原始动机

用户学习很长的 Markdown 文档时容易分心、走神。用户不想再做一个替人总结的 AI 工具，而是希望借助费曼学习法“倒逼输出”：先用自己的话讲清楚，AI 再判断理解是否覆盖主线，达到门槛后才继续下一节。

用户最核心的表达是：

> “一直看我非常容易分心或者走神，所以我就觉得应该倒逼自己输出，这种强迫自己去输出的效果可能会比单纯的输入效果好。”

> “我觉得我现在的这个核心是叫做倒逼输出。”

目前较稳定的产品定位：

> 面向长篇 Markdown 阅读的、输出优先的 Obsidian 主动学习插件。

对外最有辨识度的一句话：

> 讲不明白，就不能继续读。

但“门禁”不是为了惩罚用户。用户已经明确反对机械苛刻的评分，希望它关注主要观点，并在连续失败后允许用户自主继续。

## 2. 用户已经明确的产品原则

### 2.1 评估应关注主线，不追逐细枝末节

- 不应要求用户复述所有例子、旁支和具体细节。
- 宽松模式关注核心论点与关键逻辑。
- 严格模式也不是“每个点都必须逐字覆盖”，而是作者的主要观点都至少简单提到。
- 如果作者主要讲了三点，严格模式至少要覆盖这三点。

### 2.2 评分应有清晰的心理含义

- 用户不喜欢大量 6.x、7.x 的暧昧分数。
- 缺少主要观点时应直接判为未通过。
- 达到通过水平时，分数应至少在 7.5 左右，理解完整时尽量给 8 分以上。
- 当前代码阈值已从 6.0 调到 7.5。

### 2.3 Gate 必须保留用户自主权

- 连续两次评估失败后，显示“我已经了解（跳过）”。
- 跳过不是假装 AI 判定通过，应记录为一次用户主动跳过。
- 这项机制适用于所有学习单元，而不只是介绍段落。

### 2.4 商业化暂缓，第一阶段坚持 BYOK

- 插件本体免费开源。
- 用户自己配置 API Key，并承担模型调用费用。
- 不把作者 API Key 放进插件客户端。
- 官方托管 API、免费额度、积分或订阅以后有真实使用数据再考虑。
- 若未来提供托管 API，需要独立后端、鉴权、限流、成本控制与隐私政策。

### 2.5 多模型支持要简单可用

- 设置页提供 Provider 预设、API Key、Base URL、Model。
- 支持 OpenAI-compatible 服务，不要为了每一家都引入独立 SDK。
- 已有预设：OpenAI、DeepSeek、通义千问、OpenRouter、Moonshot/Kimi、智谱/GLM、Ollama、自定义；代码还保留 Google Gemini 原生分支。
- ChatGPT Plus 订阅不等于 OpenAI API 额度，后续说明时要区分。

### 2.6 发布与宣传偏好

- 用户希望尽快真实使用并做小红书宣传，不必等所有高级功能完成。
- 核心宣传不是“AI 帮你总结”，而是“反被动阅读 / 输出优先”。
- 小红书内容应明确 BYOK，不暗示免费 API。
- 推荐用真实流程演示：打开长文 → 写解释 → AI 反馈 → 解锁下一节。

## 3. 当前已核实状态（2026-11-28）

### 3.1 发布状态

- 插件名称：Feynman Gate。
- 插件 ID：`feynman-gate`。
- `manifest.json` 当前版本：`1.0.2`。
- 最低 Obsidian 版本：`1.7.2`。
- 已进入 Obsidian Community Plugins，不再是“尚未上架”。
- 社区页在本次整理时显示当前版本 `1.0.2`、3 次更新、45 downloads；这些数字会变化，使用时重新核实。
- 2026-11-28 在当前工作树运行 `npm run build` 成功。
- 当前分支 `main` 与 `origin/main` 对齐，整理前工作树干净。
- 当前 HEAD：`155e6e6 chore: exclude private interview materials`。

### 3.2 已实现的核心能力

- 按 Markdown heading 结构解析长文。
- 用户选择学习层级，并生成 intro / unit / review 步骤序列。
- 一次聚焦一个学习单元，并在编辑器中高亮对应范围。
- 用户用自己的话解释，AI 返回覆盖度、深度、反馈、扣分点和知识点。
- 两个评分维度都达到 7.5 才判定通过。
- 宽松 / 严格评估模式，选择会随项目状态保存。
- 连续两次未通过后提供“我已经了解（跳过）”。
- 通过后推进下一单元；父级结束时可做综合 review。
- 尝试历史、通过进度、知识点和归档记录存入插件 `data.json`，不污染原 Markdown。
- 通过文件或文件夹右键菜单选择是否启用费曼学习。
- 中英文 UI。
- Provider 预设与可编辑的 OpenAI-compatible 配置。
- Google Gemini 原生 API 分支。
- API Key 保存在本地插件数据中，请求直接发送给用户选择的服务商。

### 3.3 关键代码位置

- `src/main.ts`：插件入口、设置、文件/文件夹启用、状态装载。
- `src/api/LLMClient.ts`：Provider 预设、prompt、API 调用、JSON 解析、7.5 阈值。
- `src/components/FeynmanApp.tsx`：学习状态机、提交、跳过、review、归档。
- `src/components/FeynmanInput.tsx`：输入、严格/宽松模式、两次失败后跳过按钮。
- `src/parser/MarkdownParser.ts`：根据 Obsidian metadata cache 解析标题和正文范围。
- `src/parser/UnitSelector.ts`：把 heading 层级编译为学习步骤序列。
- `src/persistence/MetadataManager.ts`：旧 frontmatter/注释数据迁移与清理。
- `src/editor/HighlightExtension.ts`、`src/editor/Effects.ts`：CodeMirror 6 高亮。
- `src/i18n/index.tsx`：中英文文案。

## 4. 现有文档中的漂移与不能直接相信的内容

以下内容是已知不一致，不应继续照抄：

1. `README.md` 和 `README.zh-CN.md` 仍写“尚未上架 Obsidian 社区插件市场”；实际已经上架。
2. `package.json` 的版本仍是 `1.0.0`，而 `manifest.json` 与 `versions.json` 是 `1.0.2`。
3. `doc/Evaluation.md`、`doc/Workflow.md` 等部分地方仍写通过阈值 6.0；实际代码是 7.5。
4. 旧文档可能仍把评分 prompt 描述为覆盖“ALL key aspects”；当前产品决策是主线优先。
5. 旧架构示例路径可能写 `.obsidian/plugins/obsidian-feynman/`；当前合法插件 ID 和安装目录应为 `feynman-gate`。
6. `doc/Competitive-Analysis-2026-08.md` 是 2026-08-29 的时间切片，下载量、竞品版本与市场情况不能当作当前事实。
7. README 路线图中的“多智能体”只是早期候选，不是当前优先承诺。

## 5. 尚未完成、未验证或已知技术债

### 5.1 明确尚未实现

- 真正的 gap 修复闭环：列出 1–3 个缺口 → 用户逐个补写 → AI 验证缺口是否补齐。
- 间隔复习调度、到期队列、FSRS/SM-2、章节 mastery。
- 渐进式提示：无提示 → 关键词 → 相关原文。
- 跨章节综合应用挑战 / Boss Battle。
- 全库 dashboard、待复习入口和跨文件掌握视图。
- 与 Anki 或 Obsidian Spaced Repetition 的互操作。
- 无标题长文、表格、代码、图片的专门语义分块。
- 官方托管 API、账户、免费额度、计费或云同步。

### 5.2 已知技术债

- `clearedSteps` 是最大步骤索引式进度，随机跳转时可能造成进度虚高；更可靠的设计是通过步骤 ID 集合。
- review 依赖已成功单元返回的 `unitKeyPoints`；缺失时可能没有充分参考内容，应回退到原文。
- 参考内容仍通过 `content.slice(0, 2000)` 截断，长章节可能丢掉关键主线。
- 需要清理 production debug log 和部分类型不安全写法。
- 仓库没有成熟的自动测试套件；当前主要验证是 TypeScript 检查与 production build。
- README、架构文档和代码状态需要一次系统同步。

### 5.3 真实设备与多服务商验证

历史对话和代码构建不能证明所有 Provider 都真实调用成功，也不能证明 Desktop/Mobile 核心流程都已回归。需要在声称“已验证”前实际测试：

- OpenAI、DeepSeek、Qwen、OpenRouter、Moonshot、GLM、Ollama、自定义 endpoint。
- API Key 缺失、接口错误、空响应和非法 JSON。
- Desktop 与 Mobile 的完整首次使用流程。
- 从社区市场安装 1.0.2 后的真实体验，而不仅是本地开发副本。

## 6. 推荐的下一阶段优先级

如果用户没有提出新的优先级，优先建议如下：

1. 修正文档漂移：市场状态、版本号、7.5 阈值、插件目录和当前 prompt。
2. 真实安装与核心路径回归，尤其验证社区市场版而非本地开发版。
3. 修复 `clearedSteps` 与 review fallback 两个会影响学习可信度的问题。
4. 做“失败后可修复的 AI Gap Loop”。
5. 做最小章节级到期复习队列，而不是完整闪卡系统。
6. 再考虑渐进提示、综合挑战与 dashboard。

不要未经用户确认就把项目扩展成独立 Web App、完整闪卡系统、复杂游戏化或多智能体平台。

## 7. 开发与发布进度时间线

### 2026-08-29：重新扫描旧项目并形成定位

- 用户重新介绍项目动机：长文阅读易走神，希望用费曼式输出倒逼理解。
- 扫描代码并生成 `doc/Competitive-Analysis-2026-08.md`。
- 核心差异被明确为“长文按章节推进 + 强制先输出 + AI 反馈 + 通过门槛”。
- 确定先 BYOK、先发布第一版，再看真实反馈。
- 增加常见 Provider 预设、真实作者信息、MIT License、双语 README 与发布计划。
- 产品显示名确定为 Feynman Gate，以区别 Feynman Learning。

### 2026-08-29：第一次上架流程中的混乱与纠正

- 最初按旧流程准备 fork `obsidianmd/obsidian-releases` 和 PR。
- GitHub CLI 权限、跨仓库 PR 和页面含义造成较大混乱，用户明确表达担心是否误改了别人的仓库。
- 后来重新核实官方新流程：通过 `community.obsidian.md` 的 New plugin 页面提交，不再需要旧的 PR 流程。
- 临时 fork、临时本地 clone 和旧 PR 文件随后被清理。
- 这是一次重要教训：发布流程必须先核对当前官方文档，不能依赖旧记忆。

### 2026-08-29：版本与插件 ID 整理

- 初始 ID `obsidian-feynman` 被官方校验拒绝，因为插件 ID 不允许包含 `obsidian`。
- 改为 `feynman-gate`。
- 用户不希望一个尚未真正发布的首版从 `1.0.1` 开始，因此删除错误/临时 Release 与 tag，重建干净的 `1.0.0`。
- 社区目录成功识别 `1.0.0`，但自动审核又暴露代码 Error。

### 2026-08-29 至 2026-08-30：社区审核修复

- 修复直接内联样式，迁移到 CSS class。
- 设置页标题改为 Obsidian 原生 heading。
- `minAppVersion` 提升到 `1.7.2`。
- 又修复设置页标题包含插件名和 `Settings` 的两项 Error，改成中性标题 `AI Provider`。
- Artifact attestation 被判断为 Recommendation，而非阻塞 Error。

### 2026-08-30：评估体验重做

- prompt 从“覆盖所有细节”改为“主线优先”。
- 增加宽松 / 严格模式。
- 阈值从 6.0 改为 7.5。
- 两次失败后出现“我已经了解（跳过）”。
- 功能提交最终落在 `9f79ab1 feat: add flexible evaluation modes and bypass gate`。

### 2026-08-30：1.0.1 / 1.0.2 扫描策略交涉

- 一度尝试替换已存在的 `1.0.1` Release 附件，希望不额外发版本。
- 用户观察到 Obsidian 社区后台按版本保存扫描结果，替换同版本附件不会产生新的自动扫描。
- 也纠正了 `Request review` 的含义：它偏向人工评审，不等于重新跑当前版本自动扫描。
- 最终决定把审核修复与评估改动合并为 `1.0.2`，重新触发新版本扫描。
- `cc2f013 release: prepare Feynman Gate 1.0.2`。

### 2026-08-31：宣传与下一版方向

- 形成小红书定位与文案思路：反被动阅读，而非 AI 总结。
- 下一版最值得做的是 gap 修复闭环，其次是最小到期复习队列。
- 不优先做完整闪卡、复杂徽章、大量题型、多智能体或独立 Web App。

### 2026-09-01：准备从市场版本真实使用

- 用户提出卸载本地开发插件，改从插件市场安装并真实体验。
- 当时对话没有执行卸载或安装，因为还缺少明确的插件信息/后续操作记录。
- 因此“社区市场版已在真实 Vault 中安装并完成体验”不能根据聊天认定为已完成。

### 2026-11-28：本交接文件

- 汇总项目下可检索到的 5 个 Codex 对话（含当前对话）。
- 对照当前代码、Git 历史、构建和社区页面核实现状。
- `npm run build` 再次通过。
- 新建本文件，供 Claude Code 自动读取。

## 8. 重要交涉、纠错与最终结论

### 8.1 “已有 Release 会自动吸收新 commit”——不会

Git commit 不会自动更新已创建 Release 的附件。需要重新构建并重新上传附件，或发布递增版本。

### 8.2 “替换同版本附件会自动重跑社区扫描”——不能依赖

社区后台按版本保存扫描结果。最终采用递增到 1.0.2 的方式触发新扫描。

### 8.3 “Request review 就是自动重新扫描”——不准确

用户指出它更像请求人工评审。后续不要把它描述成可靠的自动重扫按钮。

### 8.4 “插件上架必须向 obsidian-releases 提 PR”——当时已过时

最初 AI 按旧流程指导并创建临时 fork，造成用户焦虑。之后核实为 Community Directory 提交流程并清理临时内容。今后必须以当期官方文档为准。

### 8.5 “第一版因小改动直接叫 1.0.1”——用户不同意

用户希望正式首发保持干净的 1.0.0。因为当时还没有真实用户安装，最终删除错误 Release/tag 并重建 1.0.0。

### 8.6 “严格意味着覆盖所有细节”——用户明确否定

严格模式只要求主要观点完整，不应把例子和旁支当成硬性门槛。

## 9. 与用户协作时的注意事项

- 先说明即将更改的真实范围，尤其涉及 GitHub Release、tag、fork、社区后台和删除操作时。
- 区分“代码已写”“构建通过”“已发布”“社区已收录”“真实设备已验证”，不要混为一谈。
- 当发布平台行为不确定时，先查当前官方文档和实际页面，不要凭旧流程猜。
- 用户会认真观察产品后台，并可能比 AI 更早发现版本扫描等真实规律；应基于证据快速纠正。
- 用户看重核心体验和产品逻辑，不希望为了功能数量而稀释产品定位。
- 保存用户已有的未相关改动，不要把私密 interview 材料或无关文档混入发布。

## 10. 对话来源索引

本文件依据以下 Codex 对话和当前仓库整理：

- `01a04dc3-10f7-7c30-99fd-755a2db033d2` — 扫描项目并调研竞品插件
- `01a050a2-7525-7940-998e-f87092a0eebf` — 放宽理解门槛与评分模式
- `01a0570a-6ced-7350-8344-b5a0b06f9f0d` — 规划小红书发帖与插件迭代
- `01a05ba3-c9f8-72d0-9c78-c3ac6957bf07` — 切换到市场版 Obsidian 插件
- `01a222fd-02a1-7710-8f6b-c3f2b4403c15` — 整理 Obsidian Feynman 项目对话（本次）

旧对话的工作目录是 `/Users/aerin/Projects/obsidian-feynman`；当前仓库已位于 `/Users/aerin/Projects/Products/obsidian-feynman`。

---

# 附录 A：用户原话档案（按时间顺序）

以下尽量保留原始措辞、口语、疑问和情绪。附件系统自动插入的说明做了最小压缩，但用户请求本身未改写。

## A1. 2026-08-29：产品动机、竞品与发布

### A1.1

> 这是我之前做的 obsidian-feymann 这个项目。它主要针对的是我对于一些 md 文档——也就是我想要学习的时候那种很长的文档，一直看我非常容易分心或者走神，所以我就觉得应该倒逼自己输出，这种强迫自己去输出的效果可能会比单纯的输入效果好。
>
> 然后这个不是叫做什么费曼学习法吗？我听说就是，你如果能够把这个东西给讲清楚、跟别人讲清楚，就是说明你学到了这个知识。所以我现在就是利用这个观点制作了这个简单的产品，它中间用的 API 也是比较简单的 DeepSeek 一次调用的 prompt API。
>
> 然后现在我根据我检索到，在 Obsidian 插件市场上面有一个也叫 Obsidian Female 还是 Female Learning 这样的一个插件，它好像有几百个下载。我觉得其实我也可以去参考它那边的功能，然后去完善我这个。
>
> 我觉得我现在的这个核心是叫做倒逼输出，它那个好像更多地是知识要点还有复习等等这些。我觉得我们可以参考一下它那边的长处，然后去完善一下我们这边的知识点，因为像现在我们做的其实还更多的是反馈式的东西，其中的一些记忆复习这些可以继续去完善。我需要你做的事情是，第一个，全面扫描我当前的项目。第二个，找到我说的这个插件，并且去检索市场上类似的插件。第三个，输出一个竞品对比报告，评估在当前我的产品优势在哪里，差异点在哪里，有什么是可以加到我这边功能来更新的。

### A1.2

> 你先修复一下，等修复完成之后，我们接下来做，我记得我写了一个同步更新脚本，这边写的内容会同步到我正在使用的Obsidian那边，这应该是本地使用的工具，我觉得我需要把它配置上线，到时候通过git同步，或者点击更新、自动更新什么的，所以我觉得当前的产品已经可以做到上线了，但是我是否需要给用户提供这些接口让用户免费使用我的API呢？因为我现在其实承担不了太多这方面的费用，在门槛这一方面，比如我让每一个用户能够免费使用多少次，后面可能引入付费，这些事情？

### A1.3

> OK，那按照现在的规划就是让用户自己去配置输入API后面的这些商业化后面再考虑，我们先发布一下，上线第一版。明天我会在小红书上发一个帖子，做一下宣传？或者你觉得我们应该再完善一点，再去做宣传

### A1.4

> 我希望它能够上线Obsidian脚本商店，然后像这样的API，我希望它能够同步支持很多，包括现在上线的ChatGPT API，还有千问API，以及等等这种比较常用的API。

### A1.5

> 那就按照你说的做，把它升级。并且也按照你说的在设置页明确显示这些东西。以及你说的上线community的时候，把这些给写好，author写Yunyan He，然后URL提供我的github个人主页还有其他你觉得需要补充的这些东西全部都把它给补充好，以及当前的这些同步路径它不会成为插件的一部分，只用于本地开发环境，然后我们开始制定上线计划。你看我们取一个什么名字能够和现在的这个已有的feymann learning 区分开

### A1.6

> OK，按照你说的，准备做1.0的release，补充最终readme内容以及提交

### A1.7

> 你可以帮我安装GitHub CLI吗？

### A1.8

> (base) aerin@MacBook-Air obsidian-feynman % gh auth login
> ? Where do you use GitHub? GitHub.com
> ? What is your preferred protocol for Git operations on this host? HTTPS
> ? Authenticate Git with your GitHub credentials? Yes
> ? How would you like to authenticate GitHub CLI? Login with a web browser
>
> ! First copy your one-time code: 55D8-CC10
> Press Enter to open https://github.com/login/device in your browser...
> ✓ Authentication complete.
> ✓ Configured git protocol
> ✓ Logged in as yunyan-he
>
> 现在是成功了吗 我之后是不是每次都需要登录还是现在已经全部OK了

### A1.9

> OK，那我们继续进行.

### A1.10

> 啥意思呀？我刚刚点击这个 Obsidian release 页面，这个网页我看到的一个 PR，然后你说是啥意思呀？没有通过， API 向他创建 Pull Request 的权限，我怎么授予他这个权限呢？

### A1.11

> 已完成

### A1.12

> 所以这个问题不是我这边的问题，是GitHub那边的问题？

### A1.13

> 是不是因为我完成了但是没有刷新啊

### A1.14

> An owner of this repository has disabled the ability to open pull requests.啥意思？我打开这个网址来看到这个玩意儿

### A1.15

> 不行啊我靠。你可以使用GitHub CLI操作吗？

### A1.16

> 啥意思呀，啥意思呀？我靠，我是做了个什么呀？Obsidian MD，这是什么东西啊？Obsidian Release，什么意思啊？我没搞懂啊。不对吧，我靠，我是不是搞错了呀？我怎么在别人那里加了这种东西啊？真的假的，会不会错了呀？

### A1.17

> 但是别人打开这个会不会看到我11分钟前请求什么merge之类的，这个感觉会不会有点奇怪呀？

### A1.18

> https://github.com/obsidianmd/obsidian-releases 看一下这个页面的MD，你确定我的操作都是合法的吗

### A1.19

> 那按照这个更稳妥的方式弄。我的这个提交的PR可以撤销吗

### A1.20

> OK，那删除，把这些东西删除。

### A1.21

> 我完成授权了.请你把多余的东西删除，然后我们按照正确的方式执行

### A1.22

> The plugin ID in your manifest.json is not allowed. Change the ID in your manifest.json to follow the manifest guidelines and try again.?

### A1.23

> 为什么要升级改成 1.0.1 啊？我感觉这个不对吧，就这么改了一点点就能升 1.0.1 吗？感觉这个开头不够完美呀。

### A1.24

> 那就按照这个方案开始修改

### A1.25

> Profile
> Plugins
> Themes
> Organizations
> Community site
> Log out
> This entry is in draft mode and not yet visible to the public. When you're ready, click Publish.
>
> Feynman Gate
> Reviews
> Date: Aug 29, 2026
> Version: 1.0.0
> Commit: 941f4fd
> Pending
> Current release
> Version 1.0.0
> Published Aug 29, 2026
> Total releases 1
> Total downloads 0
> Repository GitHub yunyan-he/obsidian-feynman
>
> 所以我现在是点击什么？点击 public吗？

### A1.26

> [用户粘贴了社区自动审核结果，其中包含 artifact attestation Recommendation]
>
> - Recommendation: Missing GitHub artifact attestations for release assets
>   - main.js
>   - styles.css

### A1.27

> 那先修复三个error。

## A2. 2026-08-30：评分模式、审核错误与 1.0.2

### A2.1

> 哦，还有一点，我觉得当前的这个 prompt 有一点要求太严格了，而且它很容易一些细枝末节的点也要求用户说。
>
> 我觉得有的时候还是需要根据主线内容来看，对于主线内容以外的一些具体的实例或者是什么什么东西，就是这种东西其实是没有那么重要的。
>
> 而且我觉得，对于这种用户尝试了多次失败的情况，这种我觉得应该提供一个“我已经明白了”的这么一个按钮，允许用户选择跳过这种 gate。
>
> 再就是也需要提供用户按钮，就是严格模式和宽松模式。但是严格模式也不能够像我前面讲的那样那么的死板，一定要把每一个点全部都说到才行。我觉得它这种 comprehensive 和 depth，它这种全面性其实主要是主要的点都说到就 OK。就比如说作者主要讲了三点，那你三点至少都要简单地讲一下才算。
>
> 而且我希望这个分数是这么给：就是尽量地给 8 分以上，就是不要给 6 点几分、7 点几分这种。要么不完整你就直接让它不通过，要么你就给一个 7.5 以上的分数，这个分数感觉会还行。

### A2.2

> 那你这些改动改好了，你看是不是需要提交 git commit？这里同步那个 1.0.1 的 release，它会同步这里吗？我不希望这里再单独发一个 1.0.2。

### A2.3

> 现在这个 1.0.1 在 plugin 那里正在 pending 中。你也继续把当前的这个 commit 一下板之后，等我们那边发布成功了，我们就只能再发一版 1.0.2 了，感觉。那到时候除了这个，我可能再做一些其他的修改吧，然后合计来发 0.2。

### A2.4

> 还有两个error，我们可以把这两个error同步修改后，连着现在的再重新刷新一下

### A2.5

> 那所以现在是不是发布替换原本旧的 1.0.1？

### A2.6

> OK，那你执行。

### A2.7

> 好像 Obsidian 那边是按照一个版本号对应一个扫描来的。好像我点击那个 check for new release，它就说已经有了一个结果了。

### A2.8

> 好像不行呢，request review好像是需要人工评审，如果觉得这个结果不对

### A2.9

> 1.0.1的已经失败了，报出了这两个错误 然后你刚刚也修好了，我觉得连着这个修好的和我们刚刚对 prompt 那些的，我们可以再提交一版变成 1.0.2，然后再扫描一下。

## A3. 2026-08-31：宣传与迭代方向

### A3.1

> 小红书我要怎么发帖 我想要介绍我这个插件的核心卖点。还有下一版本 结合竞品报告 要往哪个方向去开发？

## A4. 2026-09-01：市场版真实使用

### A4.1

> 我感觉我应该把我本地的obsidian 插件给卸载 在插件市场里面装这个 使用一下效果

## A5. 2026-11-28：交接请求

### A5.1

> 整理这个项目下我们的聊天对话，我所有的表达，我们的交涉，我们的开发进度，放到一个文件里面，这个文件是之后，如果我使用claude能够马上接受读取

---

# 附录 B：面向下一位 AI 的快速检查清单

开始任何开发任务前：

- [ ] 阅读本文件。
- [ ] 查看 `git status`，保护用户已有改动。
- [ ] 查看 `manifest.json`、`versions.json` 与 `package.json` 的版本一致性。
- [ ] 需要对外陈述市场状态时，重新核实社区页面。
- [ ] 需要修改评估逻辑时，以 `src/api/LLMClient.ts` 当前代码为准，不以旧文档中的 6.0 为准。
- [ ] 需要发布时，先查当期 Obsidian 官方发布流程。
- [ ] 将“实现、构建、发布、收录、真实设备验证”分别报告。
- [ ] 未经用户确认，不引入托管 API 成本、复杂多智能体或大范围产品转向。
