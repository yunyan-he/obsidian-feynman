import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { EvalResult, EvaluationMode } from "../types";
import { useTranslation } from "../i18n";

interface ScoreCardProps {
    label: string;
    score: number;
    threshold: number;
    active: boolean;
}

const ScoreCard = ({ label, score, threshold, active }: ScoreCardProps) => {
    const passed = score >= threshold;
    return (
        <div className={`feynman-score-card ${passed ? "pass" : "fail"} animate-fade-in`}>
            <div className="feynman-score-label">{label}</div>
            <div className="feynman-score-value">
                {score.toFixed(1)} <small>/ 10</small>
            </div>
            <div style={{ height: "3px", background: "var(--background-modifier-border)", borderRadius: "2px", marginTop: "8px", overflow: "hidden" }}>
                <div style={{ 
                    height: "100%", 
                    width: `${score * 10}%`, 
                    background: passed ? "var(--text-success)" : "var(--text-error)",
                    transition: "width 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)"
                }} />
            </div>
        </div>
    );
};

interface FeynmanInputProps {
    onSubmit: (answer: string) => Promise<EvalResult>;
    onSkip?: () => void;
    loading: boolean;
    placeholder?: string;
    mode: EvaluationMode;
    onModeChange: (mode: EvaluationMode) => void;
    failedAttempts: number;
}

export const FeynmanInput = ({ onSubmit, onSkip, loading, placeholder, mode, onModeChange, failedAttempts }: FeynmanInputProps) => {
    const { t } = useTranslation();
    const [val, setVal] = useState("");
    const [result, setResult] = useState<EvalResult | null>(null);

    const handleSubmit = async () => {
        if (!val.trim() || loading) return;
        const r = await onSubmit(val);
        setResult(r);
        if (r.passed) {
            setVal("");
        }
    };

    return (
        <div className="feynman-panel">
            <textarea
                className="feynman-textarea"
                value={val}
                onChange={(e) => setVal(e.target.value)}
                placeholder={placeholder || (t("input.placeholder.default") + t("input.shortcut"))}
                disabled={loading}
                onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit();
                }}
            />
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "10px", fontSize: "0.8rem" }}>
                <span style={{ color: "var(--text-muted)" }}>{t("input.mode")}</span>
                {(["gentle", "strict"] as const).map(option => (
                    <button key={option} onClick={() => onModeChange(option)} disabled={loading} aria-pressed={mode === option}
                        style={{ padding: "4px 9px", borderRadius: "5px", border: "1px solid var(--background-modifier-border)", background: mode === option ? "var(--interactive-accent)" : "transparent", color: mode === option ? "var(--text-on-accent)" : "var(--text-muted)" }}>
                        {t(`input.mode.${option}` as any)}
                    </button>
                ))}
            </div>
            
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "12px", gap: "10px" }}>
                {onSkip && failedAttempts >= 2 && (
                    <button
                        onClick={onSkip}
                        disabled={loading}
                        style={{ 
                            padding: "8px 16px",
                            borderRadius: "6px",
                            fontSize: "0.85rem",
                            color: "var(--text-muted)",
                            background: "transparent",
                            border: "1px solid var(--background-modifier-border)"
                        }}
                    >
                        {t("input.understood")}
                    </button>
                )}
                <button
                    onClick={handleSubmit}
                    disabled={loading || !val.trim()}
                    className="mod-cta"
                    style={{ 
                        padding: "8px 24px",
                        borderRadius: "6px",
                        fontWeight: "600",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px"
                    }}
                >
                    {loading ? (
                        <>
                            <span className="loading-icon"></span>
                            {t("input.evaluating")}
                        </>
                    ) : t("input.submit")}
                </button>
            </div>

            {result && (
                <div className="feynman-result-panel animate-fade-in" style={{ marginTop: "20px", borderTop: "1px solid var(--background-modifier-border)", paddingTop: "20px" }}>
                    <div className="feynman-score-grid">
                        <ScoreCard label={t("input.score.comprehensiveness")} score={result.comprehensiveness} threshold={result.threshold} active={true} />
                        <ScoreCard label={t("input.score.depth")} score={result.depth} threshold={result.threshold} active={true} />
                    </div>
                    
                    <div style={{ 
                        padding: "1rem", 
                        borderRadius: "8px", 
                        background: "var(--background-primary)",
                        border: "1px solid var(--background-modifier-border)",
                        fontSize: "0.9rem",
                        lineHeight: "1.6"
                    }}>
                        <div style={{ fontWeight: "600", marginBottom: "8px", color: result.passed ? "var(--text-success)" : "var(--text-accent)" }}>
                            {result.passed ? t("input.feedback.excellent") : t("input.feedback.improve")}
                        </div>
                        {result.feedback}
                    </div>

                    {result.deductions.length > 0 && (
                        <div style={{ marginTop: "15px", padding: "0 5px" }}>
                            <div style={{ fontSize: "0.8rem", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>{t("input.feedback.suggestions")}</div>
                            <ul style={{ fontSize: "0.85rem", paddingLeft: "1.2rem", margin: 0, color: "var(--text-normal)" }}>
                                {result.deductions.map((d, i) => <li key={i} style={{ marginBottom: "4px" }}>{d}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
