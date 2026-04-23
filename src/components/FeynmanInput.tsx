import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { EvalResult } from "../types";

interface ScoreCardProps {
    label: string;
    score: number;
    threshold: number;
    active: boolean;
}

const ScoreCard = ({ label, score, threshold, active }: ScoreCardProps) => {
    const passed = score >= threshold;
    return (
        <div className={`feynman-score-card ${passed ? "pass" : "fail"}`} style={{
            flex: 1,
            padding: "10px",
            borderRadius: "6px",
            background: "var(--background-secondary)",
            border: `1px solid ${passed ? "var(--text-success)" : "var(--text-error)"}`,
            opacity: active ? 1 : 0.5,
            transition: "opacity 0.3s ease"
        }}>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</div>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>{score.toFixed(1)} <span style={{ fontSize: "12px", fontWeight: "normal" }}>/ 10</span></div>
            <div style={{ height: "4px", background: "var(--background-modifier-border)", borderRadius: "2px", marginTop: "8px", overflow: "hidden" }}>
                <div style={{ 
                    height: "100%", 
                    width: `${score * 10}%`, 
                    background: passed ? "var(--text-success)" : "var(--text-error)",
                    transition: "width 1s ease-out"
                }} />
            </div>
        </div>
    );
};

interface FeynmanInputProps {
    onSubmit: (answer: string) => Promise<EvalResult>;
    loading: boolean;
}

export const FeynmanInput = ({ onSubmit, loading }: FeynmanInputProps) => {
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
        <div className="feynman-input-container" style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <textarea
                value={val}
                onChange={(e) => setVal(e.target.value)}
                placeholder="在这里写下你的理解……（⌘ + Enter 提交）"
                disabled={loading}
                style={{
                    width: "100%",
                    minHeight: "120px",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid var(--background-modifier-border)",
                    background: "var(--background-primary)",
                    color: "var(--text-normal)",
                    resize: "vertical"
                }}
                onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit();
                }}
            />
            <button
                onClick={handleSubmit}
                disabled={loading || !val.trim()}
                className="mod-cta"
                style={{ width: "100%", padding: "10px" }}
            >
                {loading ? "AI 评判中..." : "提交"}
            </button>

            {result && (
                <div className="feynman-result-panel" style={{
                    padding: "15px",
                    borderRadius: "8px",
                    background: "var(--background-secondary-alt)",
                    border: "1px solid var(--background-modifier-border)"
                }}>
                    <div style={{ display: "flex", gap: "10px", marginBottom: "15px" }}>
                        <ScoreCard label="全面性" score={result.comprehensiveness} threshold={result.threshold} active={true} />
                        <ScoreCard label="深度" score={result.depth} threshold={result.threshold} active={true} />
                    </div>
                    <p style={{ fontSize: "14px", lineHeight: "1.5" }}>{result.feedback}</p>
                    {result.deductions.length > 0 && (
                        <div style={{ marginTop: "10px" }}>
                            <div style={{ fontSize: "12px", fontWeight: "bold", color: "var(--text-error)", marginBottom: "5px" }}>待改进：</div>
                            <ul style={{ fontSize: "13px", paddingLeft: "20px" }}>
                                {result.deductions.map((d, i) => <li key={i}>{d}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
