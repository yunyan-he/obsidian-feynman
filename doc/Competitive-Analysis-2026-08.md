# Obsidian Feynman 竞品对比报告

> 调研日期：2026-08-29
>
> 范围：当前仓库实现、Obsidian 社区插件页面及公开项目说明。下载量是调研时页面显示值，会随时间变化。

## 一、结论摘要

你的产品最有价值的差异不是“AI 帮我生成学习材料”，而是“在阅读长文时强制我先用自己的话解释，并用通过门槛阻止我继续逃避”。这是一个明确的行为改变产品，而不是普通的 AI 笔记或闪卡工具。

当前最值得补齐的不是继续增加更多 AI 输出，而是把一次性的章节挑战变成长期记忆闭环：每个章节应有可追踪的掌握状态、到期复习、渐进式提示、跨章节/跨笔记综合应用，以及稳定的学习仪表盘。

建议产品定位为：**面向长篇 Markdown 阅读的“输出优先”主动学习器**。竞品可以负责“生成问题”和“安排复习”，但你的核心体验应始终是“先讲清楚，才能继续”。

## 二、当前项目扫描

### 已实现能力

| 模块 | 当前实现 | 判断 |
|---|---|---|
| 文档处理 | 使用 Obsidian metadata cache 读取标题，按标题层级构建章节树和内容映射 | 适合 Markdown 长文，结构清晰 |
| 学习粒度 | 用户选择 heading level；`UnitSelector.buildSequence` 生成 intro/unit/review 序列 | 已有层级化学习骨架 |
| 主流程 | 一个章节一个输入框；提交解释；通过后推进下一步 | 核心“倒逼输出”成立 |
| AI 评估 | OpenAI-compatible Chat Completions；另有 Google 原生 Gemini 分支；JSON 结果 | 接入灵活，但当前仍是单次评估 |
| 评分维度 | `comprehensiveness`、`depth`，阈值 6.0，返回 feedback/deductions/key_points | 已从简单关键词判断升级到概念理解判断 |
| 复合复习 | 高层 scope 结束后插入 review；聚合子单元 `key_points` | 是当前较有潜力的独特能力 |
| 进度与历史 | `attempts`、`clearedSteps`、`unitKeyPoints`、`archives` 持久化；可归档并重来 | 支持重复学习，但不是调度型复习 |
| Obsidian 集成 | 右键文件/文件夹启用；编辑器图标打开；当前章节高亮；监听文件重命名/删除 | 原生体验基础完整 |
| 设置与体验 | API key/base URL/model、中文/英文、主题适配 | 适合早期用户和开发者 |

### 当前明显边界

1. 目前是“按文件启动的一次学习项目”，没有全库 dashboard、到期队列或掌握度视图。
2. `archives` 是历史存档，不等于 spaced repetition；系统没有 FSRS/SM-2、due date、难度或回忆评级。
3. 评估是单次请求；没有 AI 追问、针对错误的二次作答、提示层级或“验证 gap 已补齐”的闭环。
4. review 依赖之前成功答案返回的 `key_points`；若章节未通过或模型返回不完整，综合复习的参考知识点可能不足。项目自己的 Reflection 文档也记录了这一风险。
5. 主要按 heading 切分，尚未看到对无标题长文、表格/代码/图片语义、跨文件知识图谱的专门处理。
6. README 写的是 OpenRouter 默认配置，但当前 `LLMClient` 已支持通用 OpenAI-compatible 和 Gemini 原生接口；文档与实现需要统一。
7. `package.json` 声称有测试脚本和 `src/__tests__`，但仓库当前文件列表没有看到测试脚本/测试目录；`npm run build` 可作为当前主要可执行验证。

## 三、竞品地图

### 1. Feynman Learning：最直接竞品

社区页面显示：约 655 downloads，当前版本 1.3.2。它覆盖四步流程“选择概念 → 简单解释 → 找出 gaps → 简化/类比”，并加入 AI tutor 追问、文章提取 3–8 个概念并排队、AI quiz、概念连接、学习推荐、三档复习间隔及三维评分。它还支持 OpenAI-compatible API、DeepSeek、GPT、Claude 代理和 Ollama 等。

它的优势是产品闭环更完整、从概念学习延伸到了复习和知识库；你的优势是更聚焦“长文阅读中的章节闯关”，且按原文结构形成顺序、用解锁门槛制造问责感。你不需要复制它的所有 dashboard 功能，但应优先吸收追问、gap 验证、概念提取和复习调度。

来源：[Obsidian Community: Feynman Learning](https://community.obsidian.md/plugins/feynman-learning)

### 2. Deep Notes：AI 主动学习工具

社区页面显示约 160 downloads。它提供 Socratic、MCQ、Feynman、Flashcards 四种模式，能从笔记生成问题、评估答案并安排下次复习，另有跨笔记语义索引和 OCR 等描述。

它的优势是模式广、上手快；你的优势是单一主流程更有学习纪律，尤其适合“我容易分心，所以必须写出来”的用户。建议借鉴它的 Socratic/MCQ 作为章节结束后的可选模式，但不要让模式选择稀释主流程。

来源：[Obsidian Community: Deep Notes](https://community.obsidian.md/plugins/deep-notes)

### 3. Spaced Repetition：成熟的复习基础设施

社区页面显示约 587k downloads、81 次更新。它支持 FSRS/SM-2、闪卡与整篇笔记复习、问答/反向问答/多行卡/填空卡、标签或文件夹牌组、到期队列和统计。

它不是你的直接体验竞品，而是必须正视的“复习标准”。你不应重新发明调度算法：可以把章节掌握记录转换成内部 review item，使用 FSRS 思路或与该插件的 Markdown/Anki 工作流互操作。

来源：[Obsidian Community: Spaced Repetition](https://community.obsidian.md/plugins/obsidian-spaced-repetition)

### 4. EngramQuest：全套 AI 学习层

它把笔记变成课程、任务地图、复习牌组、记忆图和成就系统；复习部分强调“先主动回忆，再给上下文锚点，最后给缩小范围的提示”，并使用 FSRS-5。它的覆盖范围很广，但复杂度也高。

可借鉴的是渐进式提示和“应用型 Boss Battle”，不建议在当前阶段复制其游戏化、课程、Canvas 和大量题型。你的机会是把体验做得更短、更专注、更适合一篇长文。

来源：[Obsidian Community: EngramQuest](https://community.obsidian.md/plugins/engram-quest)

### 5. 其他相邻产品

`Recall`、`True Recall`、`Echo Recall`、`LearnKit` 等主要围绕闪卡、FSRS、笔记复习或 AI 生成学习材料竞争；它们验证了 Obsidian 用户对“在原笔记里复习”的需求，但多数并不把“先写出解释、通过理解门槛后继续阅读”作为核心交互。

## 四、能力对比

| 能力 | Obsidian Feynman | Feynman Learning | Deep Notes | Spaced Repetition | EngramQuest |
|---|---:|---:|---:|---:|---:|
| 长文按章节推进 | **强** | 中 | 弱/中 | 弱 | 中 |
| 强制先输出再继续 | **强** | 中/强 | 中 | 弱 | 中 |
| AI 概念理解评估 | 中 | **强** | 中 | 无 | 依赖外部 AI |
| AI 追问与 gap 验证 | 弱 | **强** | 强（Socratic） | 无 | 中 |
| 综合章节复习 | 中 | 强 | 中 | 弱 | 中 |
| 间隔复习调度 | 弱 | 中 | 中 | **强** | **强** |
| 渐进式提示 | 弱 | 未突出 | 未突出 | 弱 | **强** |
| 闪卡/题型丰富度 | 弱 | 中 | **强** | 强 | **强** |
| 跨笔记连接 | 弱 | 强 | 强 | 弱 | 强 |
| 简洁聚焦 | **强** | 中 | 中 | 中 | 弱/中 |

## 五、建议路线图

### P0：先把“输出闭环”做扎实

- 为每个 unit 增加 `mastery`, `lastReviewedAt`, `nextReviewAt`, `reviewCount`, `stability/difficulty` 等状态。
- 复习入口优先显示“今天到期的章节”，支持按文档、掌握度、到期时间排序。
- 将“失败反馈”变成可操作的二次流程：显示 1–3 个 gap，用户逐个补写；AI 验证补写是否覆盖 gap。
- 增加渐进提示：无提示 → 关键词方向 → 原文相关段落/知识点；提示应影响评分或记录“有提示通过”。
- 修复 review 的知识点回退：优先使用 AI 提取的 reference key points；模型没有返回时，从原章节内容生成/提取稳定摘要。

### P1：让学习结果可复用

- 章节结束生成“我的解释 / AI 修正版 / 未掌握点 / 下次复习日期”的 Markdown 学习记录。
- 增加章节级题目：先做开放解释，再可选 2–3 道 MCQ、因果题或“举例/反例题”。
- 支持跨章节综合挑战：给出一个问题或情境，要求调用同一篇文档的多个概念，而不是重新背段落。
- 增加最小 dashboard：总章节数、已掌握、待复习、连续学习天数、最薄弱章节。

### P2：形成差异化壁垒

- 无标题长文的智能分块，保留段落、代码、表格和图片上下文。
- 章节与 Vault 内相关笔记的连接建议，但必须在用户确认后写入 wiki-link。
- “应用型挑战/Boss Battle”：用真实任务、诊断、决策或反例测试迁移能力。
- 可选本地模型/Ollama，并明确隐私边界；API 供应商和模型设置文档统一。
- 与 Anki/Spaced Repetition 的导出或互操作，而不是强行替代成熟 SRS。

## 六、产品决策建议

### 应该坚持

1. 以长篇 Markdown 为入口，而不是泛化成万能 AI 学习中心。
2. 把用户自己的解释作为一等数据，AI 负责评估、追问和指出缺口，而不是直接替用户总结。
3. 用章节解锁和“先回忆后提示”维护认知投入。
4. 保持数据在 Vault/Markdown 或可导出结构中，降低锁定感。

### 暂时不要优先做

- 大量视觉游戏化、成就徽章和复杂题型。
- 直接复制完整闪卡系统；成熟插件已经做得很好。
- 一次加入多智能体、多模型、多种外部同步。先证明“用户会持续回来解释和复习”。

## 七、推荐的核心指标

- 首次学习完成率：开始一个文档后完成至少 80% unit 的比例。
- 输出率：打开学习流程后实际提交解释的比例。
- 首次通过率与二次通过率：衡量门槛是否太松/太难。
- Gap 修复率：被指出的缺口中，有多少在下一次解释中消失。
- 复习回访率：到期章节在 1–3 天内被复习的比例。
- 迁移成功率：综合挑战或应用题通过率。

## 最终判断

当前项目已经有一个比普通“AI 从笔记生成闪卡”更鲜明的核心：**它把阅读行为改造成有门槛的表达行为**。短期竞争重点不是功能数量，而是把这条链补完整：

`章节解释 → AI 找 gap → 用户补 gap → 综合应用 → 到期主动回忆 → 掌握度更新`

只要这条链稳定，你就能与 Feynman Learning 的完整工作流、Deep Notes 的多模式、Spaced Repetition 的成熟调度形成互补，而不是在每个功能点上正面同质竞争。
