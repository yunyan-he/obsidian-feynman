# Evaluation — Obsidian Feynman

> 📋 **Purpose**: 深入描述 AI 评估子系统的设计原理、Prompt 工程、评分框架、质量保障策略，以及面向 AI 产品经理的核心指标体系。

---

## 1. 评估系统概述

Obsidian Feynman 的评估子系统是整个产品价值主张的核心。它回答了一个关键问题：

> **"用户真正理解了这段内容吗？"**

这一评估不依赖关键词匹配，而是模拟一位严格考官，从**知识覆盖（Comprehensiveness）**和**深层理解（Depth）**两个维度对用户的自由文本解释进行多维判断。

---

## 2. 评估维度设计

### 2.1 双维度评分框架

| 维度 | 定义 | 典型扣分场景 |
|---|---|---|
| **Comprehensiveness (覆盖度)** | 用户的解释是否涵盖了参考文本中所有关键事实、子概念和必要上下文 | 遗漏了某个子步骤、未提及重要概念的名称 |
| **Depth (深度)** | 用户是否展现了真正的理解——不仅仅是表面回忆，而是能表达因果关系、条件、影响和含义 | 只描述了"是什么"而没有"为什么"，无法解释某机制的运作原理 |

### 2.2 通过阈值

```typescript
static THRESHOLD = 6.0; // 两维度均需 ≥ 6.0 才能解锁下一步骤
const passed = comp >= this.THRESHOLD && depth >= this.THRESHOLD;
```

**阈值选择理由**:
- 6.0/10 代表"基本合格"而非"优秀"，给了用户合理的容错空间
- 两维度独立判断，防止"知识广度掩盖深度不足"或反之的情况
- 高于此阈值即可推进，不追求完美，符合费曼技术的"够用即理解"哲学

---

## 3. Prompt 工程详解

### 3.1 System Prompt 设计

```
You are a strict Feynman technique evaluator.
Compare the user's explanation against the reference content.
Assess accuracy, completeness, and depth. Focus on whether the
user explained the key concepts accurately.

Score the explanation on TWO dimensions (0–10, one decimal):
- comprehensiveness: Does it cover ALL key aspects, sub-concepts,
  and necessary context?
- depth: Does it show genuine understanding — not just surface recall,
  but cause-effect, conditions, implications?

Also list 2–4 specific deduction points for gaps, missing concepts,
or inaccuracies. If the explanation is excellent, deductions may be
an empty list.

IMPORTANT: Reply ONLY with raw JSON, absolutely no markdown fences
or extra text. Ensure all JSON keys are enclosed in double quotes
and avoid trailing commas:
{
  "key_points": ["<extracted knowledge point 1>", "<point 2>"],
  "comprehensiveness": <number 0-10>,
  "depth": <number 0-10>,
  "feedback": "<1-2 sentences in the SAME LANGUAGE the user wrote in>",
  "deductions": ["<specific missing concept or error>", ...]
}
```

### 3.2 User Message 结构

```
Section: "<heading title>"
Reference content:
<原文内容，截断至 2000 字符>

User explanation: "<用户输入的解释>"
```

**截断策略**: `content.slice(0, 2000)` — 对于超长内容，取前 2000 字符作为参考。这足以覆盖大多数实际章节，同时控制 token 消耗。

### 3.3 Review 步骤的 Prompt 变体

当 `isReview=true` 时（父级 heading 的合成复习），评估范围变为已聚合的 `key_points`：

```
You are a strict Feynman technique evaluator for a synthesis review.
The user is summarizing a chapter based on key knowledge points
from sub-sections. Assess whether they effectively synthesize these
points and capture the big picture.
[+ SCORING_INSTRUCTIONS]

---

User message:
Parent topic: "<父标题>"

Key Knowledge Points for review:
- <子单元 key point 1>
- <子单元 key point 2>
- ...

User summary: "<用户的综合总结>"
```

**设计意图**: Review 步骤不应重新评估每个细节，而是考察用户能否将多个子概念整合为一个连贯的大局理解。

---

## 4. 防幻觉工程（Anti-Hallucination）

LLM 在知识评估场景中最大的风险是"根据预训练知识而非参考文本进行评分"，导致评估结果与实际学习内容脱节。

### 4.1 上下文锚定

```typescript
// 原文直接作为 user message 的组成部分传入
const snippet = content ? content.slice(0, 2000) : "(no reference content provided)";
user = `Section: "${title}"\nReference content:\n${snippet}\n\nUser explanation: "${answer}"`;
```

模型拿到的是**完整的评估上下文**，而非仅凭 heading 标题推断用户应该知道什么。

### 4.2 角色约束

System prompt 明确规定模型扮演"严格的费曼技术评估者"角色，**对比用户解释与参考文本**，而非与模型自身的世界知识对比。

### 4.3 结构化输出约束

| API 类型 | 强制 JSON 机制 |
|---|---|
| Google Gemini Native | `generationConfig.responseMimeType: "application/json"` |
| OpenAI-compatible | `response_format: { type: "json_object" }` |

双重约束（prompt 层要求纯 JSON + API 层强制 JSON 格式）最大限度减少格式噪声。

### 4.4 JSON 清洗管道

```typescript
// 即便模型输出了 markdown 代码块包裹，也能正确解析
const cleanText = rawText.replace(/```(?:json)?|```/g, "").trim();
result = JSON.parse(cleanText);
```

---

## 5. 输出结构与数据类型

### 5.1 LLM 原始输出 (JSON Schema)

```json
{
  "key_points": [
    "Concept A is characterized by property X",
    "The relationship between B and C is causal: B → C under condition Y"
  ],
  "comprehensiveness": 7.5,
  "depth": 6.0,
  "feedback": "You correctly identified the main mechanism, but missed the edge case around Y.",
  "deductions": [
    "Missing: the role of component Z in the overall process",
    "Incomplete: did not explain WHY the threshold is set at this value"
  ]
}
```

### 5.2 内部 EvalResult 接口

```typescript
export interface EvalResult {
    comprehensiveness: number;  // 0–10，精确到一位小数
    depth: number;              // 0–10，精确到一位小数
    passed: boolean;            // comp >= 6.0 && depth >= 6.0
    feedback: string;           // 正向反馈（与用户输入同语言）
    deductions: string[];       // 具体扣分点列表
    key_points?: string[];      // 提取的标准知识点，用于 review 步骤聚合
    threshold: number;          // 当前通过阈值（= 6.0）
}
```

### 5.3 AttemptRecord 存储结构

```typescript
export interface AttemptRecord {
    id: string;           // Date.now().toString() — 时间戳 ID
    stepId: string;       // heading ID (e.g., "h-42")
    timestamp: Date;
    answer: string;       // 用户原始输入
    result: EvalResult;   // 完整评估结果
}
```

---

## 6. 数值处理与精度

```typescript
// 防止 LLM 输出非数字（如字符串 "7.5" 或 null）
const comp = Math.round((parseFloat(result.comprehensiveness) || 0) * 10) / 10;
const depth = Math.round((parseFloat(result.depth) || 0) * 10) / 10;
```

- `parseFloat()` 处理字符串数字
- `|| 0` 兜底处理 null/undefined
- `Math.round(* 10) / 10` 保持一位小数精度

---

## 7. 双后端 API 适配

```
LLMClient.evaluate()
      │
      ├── baseUrl.includes("googleapis.com") && !baseUrl.includes("openai")
      │                │
      │                ▼ Google Native API
      │         POST /models/{model}:generateContent?key={apiKey}
      │         Body: {
      │           systemInstruction: { parts: [{ text: system }] },
      │           contents: [{ role: "user", parts: [{ text: user }] }],
      │           generationConfig: { responseMimeType: "application/json" }
      │         }
      │         Response: data.candidates[0].content.parts[0].text
      │
      └── 其他（OpenAI-compatible）
                       │
                       ▼ OpenAI-compatible API
                POST /chat/completions
                Body: {
                  model, max_tokens: 800,
                  messages: [
                    { role: "system", content: system },
                    { role: "user", content: user }
                  ],
                  response_format: { type: "json_object" }
                }
                Response: data.choices[0].message.content
```

**max_tokens: 800** — 评估响应通常在 200-400 tokens，800 提供了足够缓冲而不过度浪费。

---

## 8. 评估质量指标（AI PM 视角）

### 8.1 关键业务指标

| 指标 | 定义 | 理想目标 |
|---|---|---|
| **Pass Rate** | 首次提交通过率 | 40–60%（太高说明阈值过低，太低说明 UX 差） |
| **Retry Rate** | 平均每个 unit 的提交次数 | < 2.5 次（过高说明反馈不够可操作） |
| **Skip Rate** | 用户使用 Skip 的比例 | < 20%（过高说明 LLM 评估不被信任） |
| **LLM Error Rate** | API 调用失败率 | < 1%（需监控网络 + JSON 解析错误） |
| **Review Pass Rate** | review 步骤的通过率 | 应高于普通 unit（综合理解比细节回忆更易达标） |

### 8.2 反馈质量维度

优质 `deductions` 应具备：
- **具体性**: "未解释 X 为什么导致 Y" 优于 "解释不够深入"
- **可操作性**: 用户能根据 deduction 明确补充哪部分内容
- **与参考文本的对应性**: 扣分点应能在参考文本中找到对应内容

### 8.3 语言自适应

```
"feedback": "<1-2 sentences in the SAME LANGUAGE the user wrote in>"
```

用户用中文解释 → 模型用中文给反馈  
用户用英文解释 → 模型用英文给反馈  

这一设计消除了语言切换的认知摩擦，提升多语言用户体验。

---

## 9. 评估系统的局限性与改进方向

### 9.1 已知局限

| 局限 | 描述 | 当前缓解措施 |
|---|---|---|
| **内容截断** | 超过 2000 字符的章节只评估前段 | 大多数学习单元不超过此长度 |
| **模型依赖** | 评估质量依赖所选 LLM 的能力 | 支持多模型切换，用户可选更强模型 |
| **主观性** | 不同模型对同一解释的打分可能有差异 | 明确 JSON schema + 低温度设置提高一致性 |
| **无记忆** | 每次评估独立，不考虑用户历史水平 | 未来可引入用户画像上下文 |

### 9.2 未来改进方向

#### 多 Agent 评审管道

```
用户提交 answer
      │
      ▼
[Orchestrator Agent]
      │
      ├── [Fact-Check Agent]      → 检查与参考文本的一致性
      ├── [Depth Agent]           → 分析因果链完整性
      ├── [Misconception Agent]   → 检测概念错误（非仅遗漏）
      └── [Synthesis Agent]       → 整合三个 agent 输出，生成最终 EvalResult
```

#### 自适应阈值

基于用户历史通过率动态调整阈值：
- 初学者：阈值 5.0，降低挫败感
- 高水平用户：阈值 7.5，保持挑战性

#### 嵌入式 Quiz 生成

在 review 步骤后，根据 `key_points` 生成选择题或填空题，提供额外的记忆巩固机会。
