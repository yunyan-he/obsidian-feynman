# Workflow — Obsidian Feynman

> 📋 **Purpose**: 描述系统的完整运行流程，涵盖用户旅程、数据流转、内部状态机，以及 AI 评估循环。供 AI PM 面试、产品设计复盘，以及 AI Agent 工作流参考。

---

## 1. 用户旅程全览（User Journey）

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Phase 0: Setup      Phase 1: Engage     Phase 2: Learn   Phase 3: Done │
│                                                                           │
│  安装插件            右键启用文件         主动召回循环      完成 / 归档   │
│  配置 API Key  ──►  选择学习粒度  ──►   Step × N     ──►  数据持久化    │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Phase 0: 插件初始化流程

```
Obsidian 启动
      │
      ▼
DeepReadFeynmanPlugin.onload()
      │
      ├── loadSettings()         → 从 data.json 加载全局配置
      ├── registerEditorExtension(feynmanHighlightField)
      │                          → CM6 高亮扩展注入编辑器
      ├── registerView(VIEW_TYPE_FEYNMAN, FeynmanItemView)
      │                          → 注册右侧边栏视图类型
      ├── addRibbonIcon("brain") → 左侧工具栏快速入口
      └── registerEvent(layout-change, active-leaf-change, file-menu)
                                 → 绑定工作区事件监听
```

---

## 3. Phase 1: 文件激活与状态加载

### 3.1 文件启用（Opt-in）

用户通过右键菜单将文件加入 `enabledPaths` 白名单，保证**只有主动选择的文件**才会进入费曼模式：

```
右键文件 → "Start Feynman Learning"
      │
      ▼
settings.enabledPaths.push(file.path)
saveData(settings)
      │
      ▼
updateSidebarContent()  → 触发侧边栏刷新
```

### 3.2 状态加载序列

每次文件切换（`active-leaf-change`）触发完整的状态加载：

```
active-leaf-change event
      │
      ▼
getCurrentFile() → 获取当前活跃文件
      │
      ├── 文件不在 enabledPaths → 渲染欢迎/引导界面
      │
      └── 文件在 enabledPaths
                │
                ▼
         [State Resolution]
                │
                ├── settings.projects[file.path] 存在？
                │       │── Yes → 直接使用 ProjectState
                │       └── No  → MetadataManager.load(file)
                │                       │
                │                       ├── 检测 legacy frontmatter
                │                       ├── 检测 legacy 注释块
                │                       └── 迁移 + 清理原文件
                │
                ▼
         [Document Parsing]
                │
                ├── MarkdownParser.parseFile(file)
                │       → MarkdownSection[] (含 content)
                │       → Heading[] (含 lineIndex, level)
                │       → contentMap: Record<headingId, string>
                │
                └── MarkdownParser.buildTree(headings)
                        → HeadingNode[] (嵌套树结构，用于 TreeView)
                │
                ▼
         FeynmanItemView.render(state, headings, contentMap, tree)
```

---

## 4. Phase 2: 学习核心循环

### 4.1 粒度选择（Level Selection）

首次进入未设置粒度的文件时，展示 `LevelPicker`：

```
LevelPicker 渲染
      │ 统计各 heading 层级的数量
      │ 展示为可选按钮（H1: 3个, H2: 12个, H3: 28个...）
      │
用户选择 chosenLevel = 2
      │
      ▼
setChosenLevel(2)
      │
      ▼
UnitSelector.buildSequence(headings, contentMap, chosenLevel=2)
      │
      ▼ 编译 Step 序列

示例文档结构:
  H1: Introduction       → intro step  (level 1 < chosen 2)
  H2: Core Concept A     → unit step   (level 2 = chosen 2)
  H2: Core Concept B     → unit step
  H1: Advanced Topics    → intro step
  H2: Topic X            → unit step
  H2: Topic Y            → unit step
  → H1 scope 关闭        → review step (for "Introduction")
  → H1 scope 关闭        → review step (for "Advanced Topics")

最终序列: [intro, unit, unit, review, intro, unit, unit, review]
```

### 4.2 单步学习循环（Active Recall Loop）

这是系统的核心交互循环，每个 `unit` 步骤都经历以下流程：

```
┌─────────────────────────────────────────────────────────────────┐
│                     Active Recall Loop (单步)                    │
│                                                                   │
│  1. 渲染当前 Step                                                │
│     ├── 在 React 侧边栏显示 heading 标题和步骤类型               │
│     └── 派发 CM6 StateEffect → 高亮编辑器中的对应行             │
│                                                                   │
│  2. 用户阅读高亮段落                                             │
│     └── 折叠/隐藏参考内容（费曼核心：不看书去解释）             │
│                                                                   │
│  3. 用户在 FeynmanInput 文本框中输入解释                         │
│                                                                   │
│  4. 用户点击 Submit                                              │
│     │                                                             │
│     ▼                                                             │
│  5. LLMClient.evaluate()                                         │
│     ├── 构建 system prompt（严格评估者角色）                     │
│     ├── 构建 user message（标题 + 参考内容 + 用户解释）          │
│     ├── 发送 requestUrl() → LLM API                             │
│     └── 解析 JSON 响应 → EvalResult                             │
│                                                                   │
│  6. 评估结果分支                                                 │
│     ├── Passed (comp ≥ 6.0 AND depth ≥ 6.0)                    │
│     │   ├── 缓存 key_points 到 unitKeyPoints[stepId]           │
│     │   ├── clearedSteps++                                       │
│     │   ├── 触发 debounced save (500ms)                         │
│     │   └── handleNext() → 进入下一步骤                         │
│     │                                                             │
│     └── Failed                                                   │
│         ├── 记录 AttemptRecord                                   │
│         ├── 展示 deductions（具体缺失点）                        │
│         └── 保持输入框激活，等待重试                             │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 步骤类型状态机

```
                    ┌───────────┐
               ┌───►│   intro   │───────────────────────────────┐
               │    └───────────┘                               │
               │      (只读上下文，用户确认后跳过)               │
               │                                                 │
               │    ┌───────────┐         ┌───────────┐        │
文件激活 ──►   ├───►│   unit    │──Passed─►│  unit/   │        ├──► Finish
               │    └───────────┘         │  review  │        │
               │      (主动召回)   Failed  └───────────┘        │
               │         └──────────────────────┘              │
               │                  (重试)                        │
               │    ┌───────────┐                               │
               └───►│  review   │───────────────────────────────┘
                    └───────────┘
                      (合成复习：整合子单元 key_points)
```

### 4.4 Review 步骤特殊逻辑

`review` 步骤不使用原文作为评估参考，而是汇总子单元缓存的 `key_points`：

```typescript
// 聚合当前 review step 下所有子单元的 key points
let aggregatedKeyPoints: string[] = [];
if (currentStep.type === "review" && currentStep.childIds) {
    currentStep.childIds.forEach(cid => {
        const points = unitKeyPoints[cid];
        if (points) aggregatedKeyPoints.push(...points);
    });
    aggregatedKeyPoints = Array.from(new Set(aggregatedKeyPoints)); // 去重
}

// 传入 LLMClient，告知模型评估范围为这些 key points 的综合理解
LLMClient.evaluate(..., isReview=true, aggregatedKeyPoints)
```

---

## 5. Phase 3: 会话结束与数据归档

### 5.1 完成界面

所有步骤通过后，进入 `FinishScreen`：

```
FinishScreen
  ├── 展示完成统计（已通过单元数 / 总单元数）
  ├── [Archive & Restart] → 将本次 attempts 存入 archives[]，清空当前
  └── [Clear & Restart]   → 直接清空，不归档
```

### 5.2 状态归档结构

```typescript
interface ProjectState {
    currentStepIndex: number;
    chosenLevel: number | null;
    attempts: AttemptRecord[];           // 当前会话的尝试记录
    unitKeyPoints: Record<string, string[]>; // 按 headingId 缓存的 key points
    archives?: {                          // 历史会话归档
        date: number;
        attempts: AttemptRecord[];
    }[];
    clearedSteps?: number;               // 已通过的步骤数（用于进度条）
    lastUpdated: number;
}
```

---

## 6. 数据流转图（完整）

```
╔══════════════════════════════════════════════════════════════════╗
║                    数据流转 (Data Flow)                           ║
╠══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  [Obsidian File System]                                           ║
║       │                                                           ║
║       │ app.vault.read(file)                                      ║
║       │ app.metadataCache.getFileCache(file)                      ║
║       ▼                                                           ║
║  [MarkdownParser]                                                 ║
║       │ → MarkdownSection[] (heading + content)                   ║
║       │ → Heading[] (id, level, lineIndex, endLine)               ║
║       │ → contentMap: Record<id, string>                          ║
║       ▼                                                           ║
║  [UnitSelector.buildSequence()]                                   ║
║       │ → Step[] (type: intro | unit | review)                    ║
║       ▼                                                           ║
║  [FeynmanApp React State]                                         ║
║       │ steps, currentStepIndex, attempts, chosenLevel            ║
║       │ unitKeyPoints, clearedSteps, archives                     ║
║       │                                                           ║
║       ├── onStepChange → CM6 dispatch(setFeynmanHighlight)        ║
║       │        → 编辑器高亮对应行                                  ║
║       │                                                           ║
║       └── onSubmit(answer)                                        ║
║                │                                                   ║
║                ▼                                                   ║
║         [LLMClient.evaluate()]                                    ║
║                │ buildMessages(title, content, answer)            ║
║                │ requestUrl(LLM API endpoint)                     ║
║                │ ← JSON: { key_points, comprehensiveness,        ║
║                │           depth, feedback, deductions }          ║
║                ▼                                                   ║
║         [EvalResult 更新 React State]                             ║
║                │ setAttempts / setUnitKeyPoints / setClearedSteps  ║
║                ▼                                                   ║
║         [Debounced Save (500ms)]                                  ║
║                │ onSaveState(ProjectState)                        ║
║                │ plugin.saveData(settings)                        ║
║                ▼                                                   ║
║         [data.json 持久化]                                        ║
╚══════════════════════════════════════════════════════════════════╝
```

---

## 7. 错误处理流程

```
LLMClient.evaluate() 异常
      │
      ├── API Key 未配置 → throw Error("API Key is not configured")
      │       → React catch → errorResult.feedback 显示配置提示
      │
      ├── 网络请求失败 → requestUrl throws
      │       → React catch → errorResult 显示网络错误信息
      │
      ├── JSON 解析失败 → JSON.parse throws
      │       → console.error(rawText) + throw Error("Invalid JSON format")
      │       → 用户界面显示错误 + 保留输入框内容（允许重试）
      │
      └── 空响应 → throw Error("Empty response from LLM API")
              → 同上
```

所有异常均被 `FeynmanApp.handleSubmit()` 的 try-catch 捕获，构造一个 `passed: false` 的 `errorResult` 返回给 UI，**保持输入框激活**，用户无需刷新即可重试。

---

## 8. 工作流对 AI PM 面试的价值

### 可直接引用的设计决策

| 场景 | 设计选择 | 背后思考 |
|---|---|---|
| **防止用户流失** | intro 步骤内容少于 200 字时自动跳过 | 避免在无意义的短上下文上浪费 LLM 调用 |
| **避免状态冲突** | debounce 500ms 批量写入 | 高频状态变化（如快速导航）不应触发多次 I/O |
| **多轮学习支持** | archives 归档机制 | 用户可以多次重学同一文件，历史记录可溯 |
| **LLM 成本控制** | review 步骤复用已缓存 key_points | 不需要再次传入大量原文，减少 token 消耗 |
| **用户自主权** | Skip 功能（创建满分 AttemptRecord） | 用户应能选择跳过不需要深度学习的部分 |
