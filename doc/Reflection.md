# Reflection — Obsidian Feynman

> 📋 **Purpose**: 项目复盘文档。记录设计决策背后的思考过程、踩过的坑、迭代轨迹，以及对 AI PM 面试和下一阶段 AI Agent 项目的经验迁移。

---

## 1. 项目背景与动机

### 为什么做这个插件？

AI 生成的深度研究报告（Deep Research）正变得越来越普遍，但一个核心问题始终存在：**读完之后留住多少？**

传统阅读是单向信息摄入，没有反馈回路。费曼学习法（Feynman Technique）的本质是通过"主动解释"激活深层编码——如果你能用自己的话清晰讲出来，你才真的理解了。

但人工费曼练习需要学习伙伴或笔记批改者。AI 让"随时随地获得即时反馈"成为可能。

**Obsidian Feynman 的核心命题**：
> 将 Obsidian 笔记库中的任意 Markdown 文档转化为一个带 AI 评估的费曼学习环境，以最小侵入的方式嵌入用户的现有工作流。

---

## 2. 核心设计决策的反思

### 2.1 选择 Obsidian 作为宿主平台

**决策**: 以 Obsidian 插件形式发布，而非独立 Web App。

**利**:
- 用户的笔记已经在 Obsidian 里，学习场景天然嵌入
- Obsidian SDK 提供了 MetadataCache、Editor API、Vault API——减少大量基础设施搭建
- 插件生态（community plugins）本身就是一个发现渠道
- Electron 环境突破了 CORS 限制，可以向任意 LLM 端点发请求

**弊**:
- 依赖 Obsidian 生态，用户基数受限
- Obsidian API 文档不够完善，部分行为需要反向工程
- 更新 Obsidian 版本可能导致 API 不兼容
- 插件审核流程增加发布摩擦

**复盘**: 在 0-to-1 阶段，依托成熟宿主平台（Obsidian）而非从头搭建是正确选择。但如果要扩大用户规模，需要考虑 standalone web 版或 VS Code 插件版。

---

### 2.2 存储策略迁移：从 Frontmatter 到 data.json

**v1 方案（已废弃）**: 将学习状态（进度、尝试记录）存储在 Markdown 文件的 YAML frontmatter 和注释块中。

```markdown
---
feynman-level: 2
feynman-step: 3
---

%% feynman-learning-start %%
{"attempts": [...]}
%% feynman-learning-end %%

# 正文内容...
```

**问题暴露**:
- **Git 污染**: 每次学习会话都会产生对用户笔记文件的提交，把学习记录混入笔记版本历史
- **前后台竞争**: Obsidian 的自动保存与插件的状态写入之间存在并发冲突风险
- **用户体验**: 用户打开文件看到一堆 frontmatter 和注释块，感觉"被污染了"

**v2 方案（当前）**: 集中存储在插件私有的 `data.json`，原文件完全干净。

**教训**: **用户数据和产品数据应该严格分离**。这是一个在 B 端 SaaS 产品中非常基础的原则，但在插件场景中很容易忽略。

---

### 2.3 Prompt 设计迭代

#### 第一版 Prompt 问题

初始 prompt 只要求模型"评估用户的解释是否正确"，没有明确评分维度：

```
请评估以下解释是否准确，给出评分和反馈。
```

**问题**:
- 模型返回格式不稳定（有时是 Markdown，有时是 JSON，有时是纯文本）
- 评分维度不明确，不同模型对"准确"的理解差异大
- 模型倾向于引入预训练知识（而非只对比参考文本）进行评估

#### 第二版改进

关键改进点：
1. **强制 JSON schema**: 明确规定输出结构，且通过 API 层的 `response_format` 双重约束
2. **双维度评分**: 将"覆盖度"和"深度"拆分为两个独立维度，使评分更精准
3. **上下文锚定**: 明确要求模型对比参考文本而非世界知识
4. **语言自适应**: 要求 feedback 使用与用户输入相同的语言

**教训**: **Prompt 工程是迭代工程，不是一次性设计**。越早建立明确的输出 schema，越容易在后期稳定扩展。

---

### 2.4 CodeMirror 6 集成的学习曲线

**挑战**: CM6 采用函数式、不可变状态模型，与 React 的命令式 state 更新思维有根本差异。

**踩坑**:
- 尝试直接修改 `EditorView.state` → 失败，CM6 状态不可变
- 尝试通过 DOM 操作添加高亮样式 → 样式在编辑器重绘时丢失
- 使用 CM5 API（Obsidian 旧版接口）→ CM6 中已移除

**正确方案**:
```
StateEffect.define()  →  定义高亮指令类型
StateField.define()   →  注册响应该指令的状态字段
EditorView.dispatch() →  发送事务（包含高亮指令）
```

**教训**: 在集成第三方状态管理系统（CM6、Redux 等）时，必须先理解其核心状态模型，而非用"熟悉的旧方法"强行套用。CM6 的不可变状态模型一旦理解，反而比 DOM 操作更可靠。

---

### 2.5 UnitSelector 的单调栈算法

**问题**: 如何从线性的 Heading 列表生成带 review 步骤的步骤序列，同时正确处理任意深度的嵌套结构？

**初始方案（问题版）**: 用递归处理嵌套 Heading 树。但递归深度在某些极端文档结构下会导致 stack overflow，且 review 步骤的插入时机难以控制。

**最终方案**: 使用**单调栈**进行单次遍历：
```typescript
// 当遇到更高或同级的 heading 时，弹出并触发 review
while (stack.last.level >= h.level) {
    triggerReview(stack.pop());
}
stack.push(h);

// 最终清空栈
while (stack.length > 0) triggerReview(stack.pop());
```

**教训**: 对于"括号匹配"类问题（heading 层级的开合），单调栈是最优解。这类问题在编译器（AST 构建）和代码高亮中非常常见。

---

## 3. 产品层面的反思

### 3.1 什么有效

| 设计 | 为什么有效 |
|---|---|
| **Opt-in 白名单机制** | 用户只对真正想深学的文件启用，减少噪声感 |
| **粒度自由选择** | H2 vs H3 的选择直接影响学习颗粒度，用户有控制感 |
| **双维度分开展示** | 覆盖度 7.0 / 深度 4.5 比单一总分 5.8 更有指导价值 |
| **deductions 列表** | 具体的扣分点告诉用户"差在哪里"，比"再想想"更可操作 |
| **Skip 功能** | 允许跳过不重要的短段落，减少学习摩擦 |

### 3.2 什么不够好

| 问题 | 影响 | 改进方向 |
|---|---|---|
| **无间隔重复机制** | 学完就忘，没有长期记忆巩固 | 接入 Spaced Repetition 调度 |
| **review 步骤偶尔空缺** | 当子单元没有通过时，review key_points 为空 | 回退到参考内容而非放弃 review |
| **首次使用门槛高** | 配置 API Key 对非技术用户不友好 | 提供默认 free API 或引导配置流程 |
| **无进度可视化跨文件** | 用户不知道整个 vault 的学习进展 | 全局学习 Dashboard |

### 3.3 用户心智模型与实际设计的偏差

**预期**: 用户会从第一个步骤线性学习到最后一个。

**实际**: 用户经常随机导航（用 StepNavigator 前跳后退），尝试查看后面章节的题目后再回来。

**影响**: `clearedSteps` 的计算方式（`Math.max(prev, currentStepIndex + 1)`）允许用户跳步，但如果用户在未通过的步骤上跳过，`clearedSteps` 仍然会被更新，导致进度条"虚高"。

**改进**: `clearedSteps` 应改为记录实际通过的步骤 ID 集合，而非最大步骤索引。

---

## 4. 技术债与优先级

### 当前技术债

| 问题 | 严重程度 | 说明 |
|---|---|---|
| `console.log` 污染 | 低 | `FeynmanApp.tsx` 和 `UnitSelector.ts` 中有大量 debug 日志，应在 production build 中移除 |
| `settings` 类型转换 | 低 | `(props.settings as any).language` 是类型不安全的写法 |
| `clearedSteps` 计算逻辑 | 中 | 见 3.3，当前逻辑可能导致进度虚高 |
| review key_points 空值处理 | 中 | 子单元未通过时 review 评估缺少参考内容 |
| 大文件截断策略 | 中 | `content.slice(0, 2000)` 对于极长章节可能截断关键信息 |

### 优先修复顺序

1. `clearedSteps` 逻辑（影响核心用户体验）
2. review key_points 回退策略（影响 review 步骤可靠性）
3. `console.log` 清理（影响 production 代码质量）
4. 类型安全改进（长期维护性）

---

## 5. 对 AI PM 面试的价值萃取

### 5.1 产品决策框架

从这个项目可以萃取以下产品决策模式：

**"最小侵入"原则** (`Non-invasive Design`)
> 产品功能不应破坏用户已有的工作流和数据组织方式。Frontmatter 污染问题的本质是"产品数据侵入了用户数据空间"。

**"渐进解锁"设计** (`Progressive Disclosure`)
> 不要一次性呈现所有内容，按照用户的理解深度渐进解锁。这是游戏化学习设计的核心原则。

**"可操作反馈"** (`Actionable Feedback`)
> AI 反馈的价值不在于评分高低，而在于"用户看完反馈后知道接下来要做什么"。deductions 列表的存在意义正是提供可操作的改进方向。

### 5.2 AI 产品特有的挑战

| 挑战 | 在本项目中的体现 |
|---|---|
| **延迟敏感性** | LLM 调用有 2-5 秒延迟，需要明确的 loading 状态管理 |
| **输出不确定性** | JSON 解析错误处理、JSON 清洗管道是必要的防御措施 |
| **成本控制** | max_tokens 限制、内容截断、key_points 缓存复用都是 token 成本控制手段 |
| **评估主观性** | 同一个解释，不同模型可能打出不同分数，需要校准和用户信任建立 |
| **语言无关性** | 多语言用户输入的处理，feedback 语言自适应 |

### 5.3 面试中可直接引用的技术亮点

1. **"我们使用 Obsidian 的 MetadataCache 而非全文正则扫描来提取文档结构，将解析时间从 O(N) 降至 O(H)"**
   → 展示了对性能优化的主动思考

2. **"评估系统采用双维度独立评分，防止知识广度掩盖深度不足的问题"**
   → 展示了对 AI 评估系统设计的理解

3. **"我们用 StateEffect 解耦 React 侧边栏和 CodeMirror 编辑器，满足 CM6 的不可变状态约束"**
   → 展示了对复杂前端集成的处理能力

4. **"将 Prompt 防幻觉设计从'依赖模型世界知识'改为'上下文锚定到参考文本'，解决了跨模型评估一致性问题"**
   → 展示了 Prompt 工程的迭代思维

---

## 6. 对下一阶段 AI Agent 项目的启示

### 6.1 单 LLM 调用 → Multi-Agent Pipeline

当前架构是单次 LLM 调用完成所有评估。这在简单场景下够用，但在需要更细粒度控制时，单次调用的局限性会暴露：

- 不同维度（事实核查 vs 深度推理）可能需要不同的 prompt 策略甚至不同的模型
- 单次调用失败即全部失败，无法部分重试
- 难以在不同步骤之间共享中间推理结果

**下一步**: 将评估 pipeline 改造为 Agent 链（Chain of Agents），每个 agent 专注单一能力维度，Orchestrator 负责聚合最终结果。

### 6.2 状态管理的设计迁移

本项目的 `ProjectState`（`unitKeyPoints`, `attempts`, `archives`）实际上是一个**领域特定的持久化记忆系统**（Domain-specific Memory）。

这与 AI Agent 项目中的记忆管理模式高度同构：
- `unitKeyPoints` → Agent 的短期工作记忆（per-session facts）
- `archives` → Agent 的长期记忆（cross-session history）
- `debounced save` → Agent 的记忆持久化策略

**下一步**: 将此记忆模型抽象化，使其可以被不同类型的 AI Agent（学习、写作、研究）复用。

### 6.3 Prompt Schema 即 API Contract

本项目最重要的工程教训之一：**Prompt 的 JSON schema 就是 LLM 的接口契约**。

每次修改 `EvalResult` 结构都需要同步更新：
- System prompt 中的 JSON template
- TypeScript 接口定义
- React 组件中的字段引用

如果能用代码生成 prompt schema（TypeScript interface → JSON schema → prompt template），可以大幅减少这类同步问题。

**下一步**: 探索 Zod schema 或 JSON Schema 驱动的 prompt 生成，实现"类型即 Prompt"。

---

## 7. 总结

Obsidian Feynman 在技术上是一个**中等复杂度**的 Obsidian 插件，但它包含了多个在 AI 产品开发中普遍适用的设计模式：

- **AI 评估系统设计**（双维度评分、防幻觉、结构化输出）
- **AI 成本与质量平衡**（内容截断、缓存复用、max_tokens 控制）
- **复杂前端状态管理**（跨边界事件、防抖写入、数据迁移）
- **用户数据与产品数据分离**（Non-invasive 原则）

这些经验可以直接迁移到 AI Agent 项目、AI 产品设计，以及任何需要将 LLM 嵌入现有工作流的场景中。
