import * as React from "react";
const { createContext, useContext } = React;
type ReactNode = React.ReactNode;

export type Language = "en" | "zh";

const en = {
    // App Header & Setup
    "setup.welcome": "Ready to learn?",
    "setup.desc": "Open a Markdown note on the left, and I will guide you through understanding its knowledge deeply.",
    "setup.notEnabled": "Feynman learning is not enabled for this file. To enable it, right-click the file or its parent folder in the file explorer and select 'Start Feynman Learning'.",
    "setup.title": "Setup",
    "app.mission": "Current Mission",
    "app.level": "Level: H",
    "app.hideTree": "Hide Tree",
    "app.debugTree": "Debug Tree",
    "app.treeTitle": "Parsed Heading Tree:",
    
    // Steps & Types
    "step.intro": "📝 Introduction",
    "step.review": "🔄 Comprehensive Review",
    "step.unit": "🎯 Learning Unit",
    "step.noTitle": "No Title",
    "step.includes": "Includes sub-units: ",
    
    // Feynman Input
    "input.placeholder.intro": "Please briefly summarize this introduction in your own words...",
    "input.placeholder.review": "Please comprehensively summarize the core logic of '{title}'...",
    "input.placeholder.default": "Enter your Feynman explanation here...",
    "input.shortcut": " (⌘ + Enter to submit)",
    "input.skip": "I already know this (Skip)",
    "input.understood": "I understand this (Continue)",
    "input.mode": "Evaluation:",
    "input.mode.gentle": "Gentle",
    "input.mode.strict": "Strict",
    "input.evaluating": "Evaluating...",
    "input.submit": "Submit Understanding",
    "input.score.comprehensiveness": "Comprehensiveness",
    "input.score.depth": "Depth",
    "input.feedback.excellent": "✨ Excellent!",
    "input.feedback.improve": "💡 Room for improvement",
    "input.feedback.suggestions": "Suggestions for Improvement",
    
    // Evaluation Results
    "eval.passed": "Passed",
    "eval.failed": "Failed",
    "eval.skipReason": "User skipped: already knows the background information.",
    "eval.skipAnswer": "(Skipped: Already known)",
    "eval.error": "❌ Error: ",
    
    // Step Navigator
    "nav.step": "Step {current} / {total}",
    "nav.explored": "{progress}% Explored",
    "nav.prev": "Previous",
    "nav.next": "Next",
    
    // Attempt History
    "history.confirmDelete": "Confirm Delete",
    "history.cancel": "Cancel",
    "history.copied": "Copied",
    "history.copy": "Copy",
    "history.suggestions": "Suggestions",
    "history.comprehensiveness": "Comprehensiveness",
    "history.depth": "Depth",
    "history.title": "Attempt History",
    
    // Level Picker
    "picker.h1": "Level 1 (H1)",
    "picker.h2": "Level 2 (H2)",
    "picker.h3": "Level 3 (H3)",
    "picker.h4": "Level 4 (H4)",
    "picker.h5": "Level 5 (H5)",
    "picker.h6": "Level 6 (H6)",
    "picker.title": "Select Learning Granularity",
    "picker.desc": "Please choose which heading level serves as the core learning unit.",
    "picker.units": "{cnt} units",
    "picker.start": "Start Learning Journey",
    
    // Finish Screen
    "finish.title": "Outstanding!",
    "finish.desc": "You have successfully completed a Feynman-style deep learning of this document, mastering ",
    "finish.units": " core knowledge points.",
    "finish.review": "📖 Review Learning History",
    "finish.restart": "🔄 Restart Learning",
    "finish.restartConfirm": "Restart Learning:",
    "finish.archive": "📦 Archive and Restart (Keep records)",
    "finish.clear": "🗑️ Clear All and Restart",
};

const zh = {
    // App Header & Setup
    "setup.welcome": "准备开始学习？",
    "setup.desc": "在左侧打开一个 Markdown 笔记，我将陪你一起深入理解其中的知识。",
    "setup.notEnabled": "当前文件未开启费曼学习。若要开启，请在左侧文件浏览器中右键点击该文件或其所在的文件夹，选择「开始费曼学习」。",
    "setup.title": "Setup",
    "app.mission": "Current Mission",
    "app.level": "Level: H",
    "app.hideTree": "Hide Tree",
    "app.debugTree": "Debug Tree",
    "app.treeTitle": "Parsed Heading Tree:",
    
    // Steps & Types
    "step.intro": "📝 前置介绍",
    "step.review": "🔄 综合复习",
    "step.unit": "🎯 学习单元",
    "step.noTitle": "No Title",
    "step.includes": "包含子单元：",
    
    // Feynman Input
    "input.placeholder.intro": "请用自己的话简单概括这段介绍...",
    "input.placeholder.review": "请综合总结「{title}」这一章节的核心逻辑...",
    "input.placeholder.default": "在此输入您的费曼复述...",
    "input.shortcut": " (⌘ + Enter 提交)",
    "input.skip": "我已经了解 (跳过)",
    "input.understood": "我已经明白了（继续）",
    "input.mode": "评估模式：",
    "input.mode.gentle": "宽松",
    "input.mode.strict": "严格",
    "input.evaluating": "评判中...",
    "input.submit": "提交理解",
    "input.score.comprehensiveness": "全面性",
    "input.score.depth": "深度",
    "input.feedback.excellent": "✨ 表现出色！",
    "input.feedback.improve": "💡 仍有提升空间",
    "input.feedback.suggestions": "改进建议",
    
    // Evaluation Results
    "eval.passed": "已通过",
    "eval.failed": "未通过",
    "eval.skipReason": "用户已标记为已知晓该背景信息。",
    "eval.skipAnswer": "(跳过：已知晓)",
    "eval.error": "❌ 错误：",
    
    // Step Navigator
    "nav.step": "步骤 {current} / {total}",
    "nav.explored": "{progress}% 已探索",
    "nav.prev": "上一步",
    "nav.next": "下一步",
    
    // Attempt History
    "history.confirmDelete": "确认删除",
    "history.cancel": "取消",
    "history.copied": "已复制",
    "history.copy": "复制",
    "history.suggestions": "改进建议",
    "history.comprehensiveness": "全面性",
    "history.depth": "深度",
    "history.title": "历史记录",
    
    // Level Picker
    "picker.h1": "一级标题 (H1)",
    "picker.h2": "二级标题 (H2)",
    "picker.h3": "三级标题 (H3)",
    "picker.h4": "四级标题 (H4)",
    "picker.h5": "五级标题 (H5)",
    "picker.h6": "六级标题 (H6)",
    "picker.title": "选择学习粒度",
    "picker.desc": "请选择哪一级标题作为核心学习单元。",
    "picker.units": "{cnt} 个单元",
    "picker.start": "开始学习之旅",
    
    // Finish Screen
    "finish.title": "出类拔萃！",
    "finish.desc": "您已成功完成了对该文档的费曼式深度学习，攻克了 ",
    "finish.units": " 个核心知识点。",
    "finish.review": "📖 回顾学习记录",
    "finish.restart": "🔄 重新开启学习",
    "finish.restartConfirm": "重新开启学习：",
    "finish.archive": "📦 归档并重来 (保留记录)",
    "finish.clear": "🗑️ 清空记录并重来",
};

const dictionaries = { en, zh };

type Dictionary = typeof en;
export type TranslationKey = keyof Dictionary;

interface I18nContextType {
    language: Language;
    t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType>({
    language: "en",
    t: (key: TranslationKey) => en[key] || key,
});

export const useTranslation = () => useContext(I18nContext);

interface I18nProviderProps {
    language: Language;
    children: ReactNode;
}

export const I18nProvider = ({ language, children }: I18nProviderProps) => {
    const t = (key: TranslationKey, vars?: Record<string, string | number>): string => {
        let text = dictionaries[language]?.[key] || dictionaries["en"][key] || key;
        if (vars) {
            for (const [k, v] of Object.entries(vars)) {
                text = text.replace(`{${k}}`, String(v));
            }
        }
        return text;
    };

    return (
        <I18nContext.Provider value={{ language, t }}>
            {children}
        </I18nContext.Provider>
    );
};
