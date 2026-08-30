import { requestUrl, RequestUrlParam } from "obsidian";
import { EvalResult, EvaluationMode } from "../types";

export interface LLMSettings {
    provider?: string;
    apiKey: string;
    baseUrl: string;
    model: string;
}

export const PROVIDER_PRESETS: Record<string, { name: string; baseUrl: string; model: string }> = {
    openrouter: { name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-oss-120b:free" },
    openai: { name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
    deepseek: { name: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
    qwen: { name: "通义千问 / Qwen", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus" },
    moonshot: { name: "Moonshot / Kimi", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
    zhipu: { name: "智谱 / GLM", baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4-flash" },
    ollama: { name: "Ollama (本地)", baseUrl: "http://localhost:11434/v1", model: "llama3.2" },
    custom: { name: "自定义 OpenAI-compatible", baseUrl: "", model: "" }
};

const SCORING_INSTRUCTIONS = (mode: EvaluationMode) => `
Score the explanation on TWO dimensions (0–10, one decimal). First identify the MAIN LINE: the central thesis and the major points the author develops. Do not require every example, minor detail, wording, or side note.
- comprehensiveness: Does it cover the main line and briefly address every major point? Examples and secondary details are optional unless they are necessary to understand the main line.
- depth: Does it show genuine understanding of the main line — especially cause-effect, conditions, and implications where the reference makes them important?

Evaluation mode: ${mode === "strict" ? "STRICT" : "GENTLE"}.
${mode === "strict" ? "In strict mode, every major point must be mentioned at least briefly, but do not demand exhaustive details." : "In gentle mode, prioritize the central thesis and the most important major points; do not penalize omitted examples or minor details."}
Use a clear pass boundary: if a major point is missing or the explanation is materially incomplete, set passed-quality scores below 7.5; otherwise score 7.5 or higher, preferably 8.0+ when the understanding is solid.

Also list 2–4 specific deduction points for gaps, missing concepts, or inaccuracies.
If the explanation is excellent, deductions may be an empty list.

IMPORTANT: Reply ONLY with raw JSON, absolutely no markdown fences or extra text. Ensure all JSON keys are enclosed in double quotes and avoid trailing commas:
{
  "key_points": ["<extracted standard knowledge point 1 from reference>", "<point 2>"],
  "comprehensiveness": <number 0-10>,
  "depth": <number 0-10>,
  "feedback": "<1-2 sentences in the SAME LANGUAGE the user wrote in, highlighting what was good>",
  "deductions": ["<specific missing concept or error based on the key_points>", ...]
}`;

export class LLMClient {
    static THRESHOLD = 7.5;

    static async evaluate(
        settings: LLMSettings,
        title: string,
        content: string,
        answer: string,
        isReview: boolean = false,
        keyPoints?: string[],
        mode: EvaluationMode = "gentle"
    ): Promise<EvalResult> {
        if (!settings.apiKey) {
            throw new Error("API Key is not configured. Please check plugin settings.");
        }

        const { system, user } = this.buildMessages(title, content, answer, isReview, keyPoints, mode);
        const isGoogleNative = settings.baseUrl.includes("googleapis.com") && !settings.baseUrl.includes("openai");

        // ... existing request logic ...
        let requestParam: RequestUrlParam;

        if (isGoogleNative) {
            const url = `${settings.baseUrl.replace(/\/$/, "")}/models/${settings.model}:generateContent?key=${settings.apiKey}`;
            requestParam = {
                url,
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{ text: system }]
                    },
                    contents: [
                        { role: "user", parts: [{ text: user }] }
                    ],
                    generationConfig: {
                        responseMimeType: "application/json"
                    }
                })
            };
        } else {
            const url = `${settings.baseUrl.replace(/\/$/, "")}/chat/completions`;
            requestParam = {
                url,
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${settings.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: settings.model,
                    max_tokens: 800,
                    messages: [
                        { role: "system", content: system },
                        { role: "user", content: user },
                        // Hint for OpenAI models to be concise and follow JSON schema
                    ],
                    response_format: { type: "json_object" }
                })
            };
        }

        try {
            const response = await requestUrl(requestParam);
            const data = response.json;

            let rawText: string;
            if (isGoogleNative) {
                rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
            } else {
                rawText = data.choices?.[0]?.message?.content;
            }

            if (!rawText) {
                throw new Error("Empty response from LLM API");
            }

            const cleanText = rawText.replace(/```(?:json)?|```/g, "").trim();
            
            let result;
            try {
                result = JSON.parse(cleanText);
            } catch (e: unknown) {
                console.error("Failed to parse LLM JSON response. Raw text:", rawText);
                const parseMessage = e instanceof Error ? e.message : String(e);
                throw new Error(`Invalid JSON format returned by LLM. See console for details. Original error: ${parseMessage}`);
            }

            const comp = Math.round((parseFloat(result.comprehensiveness) || 0) * 10) / 10;
            const depth = Math.round((parseFloat(result.depth) || 0) * 10) / 10;
            const passed = comp >= this.THRESHOLD && depth >= this.THRESHOLD;

            return {
                comprehensiveness: comp,
                depth: depth,
                passed,
                feedback: result.feedback || "",
                deductions: result.deductions || [],
                key_points: result.key_points || [],
                threshold: this.THRESHOLD
            };
        } catch (error) {
            console.error("Feynman LLM Error:", error);
            throw new Error(`LLM API Error: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private static buildMessages(title: string, content: string, answer: string, isReview: boolean, keyPoints?: string[], mode: EvaluationMode = "gentle") {
        let system: string;
        let user: string;

        if (isReview) {
            system = "You are a strict Feynman technique evaluator for a synthesis review. " +
                     "The user is summarizing a chapter based on key knowledge points from sub-sections. " +
                     "Assess whether they effectively synthesize these points and capture the big picture.\n" +
                     SCORING_INSTRUCTIONS(mode);
            
            const context = keyPoints && keyPoints.length > 0 
                ? `Key Knowledge Points for review:\n- ${keyPoints.join("\n- ")}`
                : `Reference content:\n${content.slice(0, 2000)}`;

            user = `Parent topic: "${title}"\n\n${context}\n\nUser summary: "${answer}"`;
        } else {
            system = "You are a strict Feynman technique evaluator. " +
                     "Compare the user's explanation against the reference content. " +
                     "Assess accuracy, completeness, and depth. Focus on whether the user explained the key concepts accurately.\n" +
                     SCORING_INSTRUCTIONS(mode);
            
            const snippet = content ? content.slice(0, 2000) : "(no reference content provided)";
            user = `Section: "${title}"\nReference content:\n${snippet}\n\nUser explanation: "${answer}"`;
        }

        return { system, user };
    }
}
