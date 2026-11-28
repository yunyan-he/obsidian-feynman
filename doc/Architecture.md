# Architecture — Obsidian Feynman

> 📋 **Purpose**: 本文档从系统设计视角完整描述 `obsidian-feynman` 的技术架构，供 AI PM 面试准备、AI Agent 项目参考，以及向工程师和研究者阐明设计决策使用。

---

## 1. 系统定位与设计哲学

**Obsidian Feynman** 是一个运行在 Obsidian 桌面客户端内的 AI 增强型主动学习插件。它将被动阅读转化为结构化的费曼式主动召回过程，并通过 LLM 对用户的概念理解进行实时评估。

### 核心设计原则

| 原则 | 实现方式 |
|---|---|
| **Zero-server** | 所有逻辑运行在客户端，无需独立后端 |
| **Non-invasive** | 学习状态不污染用户笔记文件 |
| **Model-agnostic** | LLM 层支持 OpenAI、Google Gemini、OpenRouter 等多种 API |
| **Obsidian-native** | 深度利用 Obsidian SDK，与宿主 UI 无缝融合 |
| **Progressive disclosure** | 按 Heading 层级渐进解锁，避免认知超载 |

---

## 2. 执行环境

Obsidian 是基于 **Electron** 构建的桌面应用，其插件在一个混合执行环境中运行：

```
┌─────────────────────────────────────────────────────────────────┐
│                    Obsidian Desktop App (Electron)               │
│                                                                   │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                  Chromium Renderer Process               │   │
│   │   ✅ DOM APIs        ✅ Browser APIs      ✅ React UI   │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                   │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                    Node.js Main Process                   │   │
│   │   ✅ File System     ✅ Native Modules   ✅ Network      │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                   │
│   ⚠️  No external database  ⚠️  No backend server                │
│   ⚠️  No browser CORS restrictions (via requestUrl API)          │
└─────────────────────────────────────────────────────────────────┘
```

这个执行环境赋予插件几个关键能力：
- **直接文件系统访问**：无需 HTTP 请求读写笔记
- **绕过 CORS 限制**：通过 `requestUrl()` API 向任意 LLM 端点发送请求
- **无需 bundle 优化**：不存在浏览器传输成本约束

---

## 3. 整体架构图

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Obsidian (Host App)                           │
│                                                                        │
│  ┌────────────────────────┐        ┌─────────────────────────────┐   │
│  │   Markdown Editor View  │        │   Right Sidebar (ItemView)   │   │
│  │  ┌──────────────────┐  │        │  ┌───────────────────────┐  │   │
│  │  │  CodeMirror 6    │  │◄──────►│  │  FeynmanItemView.tsx  │  │   │
│  │  │  (CM6 Editor)    │  │  sync  │  │  (React 18 Mount)     │  │   │
│  │  └──────────────────┘  │        │  └───────────┬───────────┘  │   │
│  └────────────────────────┘        │              │               │   │
│                                     │  ┌───────────▼───────────┐  │   │
│                                     │  │    FeynmanApp.tsx      │  │   │
│                                     │  │  (State Container)     │  │   │
│                                     │  └───────────────────────┘  │   │
│                                     └─────────────────────────────┘   │
│                                                                        │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                   DeepReadFeynmanPlugin (main.ts)               │   │
│  │                                                                  │   │
│  │  ┌──────────────────┐  ┌───────────────────┐  ┌─────────────┐ │   │
│  │  │  MarkdownParser  │  │  MetadataManager   │  │  LLMClient  │ │   │
│  │  │  (AST / Cache)   │  │  (State / Migrate) │  │  (AI Eval)  │ │   │
│  │  └──────────────────┘  └───────────────────┘  └──────┬──────┘ │   │
│  └────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────-┘
                                                            │ JSON/HTTPS
                                                            ▼
                                           ┌──────────────────────────┐
                                           │  LLM API (External)       │
                                           │  • OpenRouter             │
                                           │  • Google Gemini          │
                                           │  • Any OpenAI-compat API  │
                                           └──────────────────────────┘
```

---

## 4. 分层架构详解

### Layer 0 — Plugin Entry Point

**文件**: `src/main.ts`

这是 Obsidian 插件的生命周期入口，负责：

1. **注册 CodeMirror 6 Extension**：`feynmanHighlightField` 被全局注入到编辑器状态机。
2. **注册 ItemView**：将 React 组件树挂载到 Obsidian 右侧边栏。
3. **注册事件监听**：
   - `layout-change` → 刷新 header 按钮
   - `active-leaf-change` → 更新侧边栏内容
   - `file-menu` → 提供右键"开始/停止费曼学习"选项
4. **持有全局 settings**：`DeepReadFeynmanSettings` 作为单一状态源。

```typescript
// 全局设置接口 — 单一真相源
export interface DeepReadFeynmanSettings {
    apiKey: string;           // LLM API Key
    baseUrl: string;          // API endpoint
    model: string;            // 模型选择
    language: "en" | "zh";   // UI 语言
    enabledPaths: string[];   // 已启用费曼模式的文件路径
    projects: Record<string, ProjectState>; // 每个文件的学习状态
}
```

---

### Layer 1 — Document Parsing Layer

**文件**: `src/parser/MarkdownParser.ts`, `src/parser/UnitSelector.ts`

#### MarkdownParser — 基于缓存的 AST 解析

与朴素的正则解析不同，本插件利用 Obsidian 的后台预计算缓存：

```
app.metadataCache.getFileCache(file).headings
     │
     ▼ (已经包含: heading level, position, startLine)

for each heading pair [H_i, H_{i+1}]:
    endLine = H_{i+1}.startLine - 1
    content = lines[H_i.startLine + 1 : endLine].join('\n')
```

**时间复杂度**: O(H)，其中 H = heading 数量，而非 O(N) 全文扫描。

**输出**: `MarkdownSection[]` — 每个 section 包含 heading 元数据和正文内容。

#### UnitSelector — 步骤序列编译器

基于用户选择的学习粒度（`chosenLevel`），将 heading 列表编译为线性的 `Step[]` 序列：

```
heading.level < chosenLevel  →  Step(type: "intro")   // 只读上下文
heading.level === chosenLevel →  Step(type: "unit")    // 主动召回单元
heading.level > chosenLevel  →  忽略（合并至父级内容中）

当高层 heading 关闭时 →  Step(type: "review")          // 合成复习
```

**关键算法**: 使用单调栈（monotonic stack）跟踪父级 heading，在 scope 关闭时自动插入 review 步骤：

```typescript
while (stack.last.level >= h.level) {
    const closed = stack.pop();
    triggerReview(closed);  // 自动生成 review step
}
```

---

### Layer 2 — Editor Integration Layer

**文件**: `src/editor/HighlightExtension.ts`, `src/editor/Effects.ts`

CM6 采用不可变状态 + 事务（Transaction）模型：

```
React State Change
      │
      ▼
onStepChange callback
      │
      ▼
cm.dispatch({ effects: setFeynmanHighlight.of({ from, to }) })
      │
      ▼  (CM6 StateField 拦截事务)
feynmanHighlightField.update()
      │
      ▼
map line numbers → character offsets (doc.line(n).from/to)
      │
      ▼
register Decoration → add CSS class `.feynman-active-line`
```

**设计要点**: `StateEffect` 实现了 React 视图层与编辑器渲染层的完全解耦，满足 CM6 的不可变状态约束。

---

### Layer 3 — UI / React Component Layer

**文件**: `src/components/`, `src/views/FeynmanItemView.tsx`

#### 组件树

```
FeynmanApp (i18n Provider + Props Wrapper)
└── FeynmanAppContent (Main State Container)
    ├── LevelPicker          — 选择学习粒度 (H1-H6)
    ├── StepNavigator        — 步骤导航 + 进度条
    ├── [TreeView]           — 调试用 Heading 树（可折叠）
    ├── FeynmanInput         — 输入框 + 提交逻辑
    │   └── ScoreCard        — 评分结果展示
    ├── AttemptHistory       — 当前步骤的历史尝试
    └── FinishScreen         — 完成界面（支持归档/重启）
```

#### 状态持久化策略（防抖写入）

```typescript
useEffect(() => {
    const timer = setTimeout(() => {
        onSaveState({ attempts, chosenLevel, currentStepIndex, ... });
    }, 500);
    return () => clearTimeout(timer);
}, [attempts, chosenLevel, currentStepIndex, clearedSteps, unitKeyPoints, archives]);
```

---

### Layer 4 — Persistence Layer

**文件**: `src/persistence/MetadataManager.ts`

#### 存储结构

```json
// <vault>/.obsidian/plugins/obsidian-feynman/data.json
{
  "enabledPaths": ["notes/AI Research.md"],
  "projects": {
    "notes/AI Research.md": {
      "currentStepIndex": 3,
      "chosenLevel": 2,
      "attempts": [...],
      "unitKeyPoints": { "h-42": ["key point 1", "..."] },
      "clearedSteps": 3,
      "lastUpdated": 1719385200000
    }
  }
}
```

#### 迁移管道（Legacy Migration）

```
文件打开
  ├── data.json 中存在 ProjectState → 直接加载
  └── 不存在 → MetadataManager.load()
                ├── 检测 YAML frontmatter 中 feynman-* 属性
                ├── 检测 %% feynman-learning-start %% 注释块
                ├── 找到 → 迁移到 data.json + MetadataManager.clean()
                └── 未找到 → 返回空 ProjectState
```

---

### Layer 5 — LLM Evaluation Layer

**文件**: `src/api/LLMClient.ts`

#### 双模式 API 路由

```typescript
// 根据 baseUrl 自动选择 API 格式
const isGoogleNative = baseUrl.includes("googleapis.com") && !baseUrl.includes("openai");
```

| 模式 | API 格式 | 结构化输出方式 |
|---|---|---|
| Google Gemini Native | `systemInstruction` + `contents` | `responseMimeType: "application/json"` |
| OpenAI-compatible | `role: system/user` messages | `response_format: { type: "json_object" }` |

#### 评估维度

| 维度 | 范围 | 通过阈值 | 评估标准 |
|---|---|---|---|
| Comprehensiveness | 0–10 | ≥ 6.0 | 是否覆盖所有关键事实、子概念和上下文 |
| Depth | 0–10 | ≥ 6.0 | 是否展现因果关系、条件、影响等深层理解 |

---

## 5. 关键技术决策记录（ADR）

### ADR-1: Obsidian MetadataCache 而非手动正则解析

**决策**: 使用 `app.metadataCache.getFileCache(file).headings`。
**理由**: 将解析时间从 O(N) 降至 O(H)，且 Obsidian 已在文件修改时异步维护缓存。

### ADR-2: 状态存储从 Frontmatter 迁移至 data.json

**决策**: 集中存储在插件私有的 `data.json`。
**理由**: 保持用户笔记文件干净，避免 Git 历史污染，消除并发写入冲突风险。

### ADR-3: CodeMirror 6 StateEffect 解耦高亮

**决策**: 定义 `StateEffect<{from, to} | null>`，通过 `cm.dispatch()` 传递高亮指令。
**理由**: CM6 不允许直接修改编辑器状态，StateEffect 是官方推荐的跨边界通信模式。

### ADR-4: Obsidian `requestUrl` 替代 `fetch`

**决策**: 使用 Obsidian 提供的 `requestUrl()` 而非浏览器原生 `fetch`。
**理由**: 浏览器 `fetch` 在 Electron 渲染进程中受 CORS 约束，`requestUrl` 通过 Node.js 进程发送请求天然绕过 CORS。

---

## 6. AI Agent 演进路径

当前架构使用单一 LLM 调用评估。未来可演进为多 agent 评审管道：

```
用户提交解释
      │
      ▼
[Agent Orchestrator]
      ├── Agent A: 事实核查 (Comprehensiveness)
      ├── Agent B: 深度评估 (Depth / Reasoning)
      ├── Agent C: 概念类比检测
      └── Agent D: 综合反馈合成
              │
              ▼
        EvalResult (合成得分 + 多维反馈)
```

此演进仅需修改 `LLMClient.ts` 和 `EvalResult` 接口，不影响上层 React 状态管理逻辑。
