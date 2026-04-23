import * as React from "react";
import { AttemptRecord } from "../types";

interface AttemptHistoryProps {
    attempts: AttemptRecord[];
}

export const AttemptHistory = ({ attempts }: AttemptHistoryProps) => {
    if (attempts.length === 0) return null;

    return (
        <div className="feynman-history" style={{ marginTop: "30px" }}>
            <h3 style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "15px", borderBottom: "1px solid var(--background-modifier-border)", paddingBottom: "5px" }}>
                历史尝试 ({attempts.length})
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {attempts.map((attempt) => (
                    <div key={attempt.id} style={{
                        padding: "12px",
                        borderRadius: "8px",
                        background: "var(--background-secondary)",
                        borderLeft: `4px solid ${attempt.result.passed ? "var(--text-success)" : "var(--text-error)"}`
                    }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "12px", color: "var(--text-muted)" }}>
                            <span>{attempt.timestamp.toLocaleTimeString()}</span>
                            <span>{attempt.result.passed ? "✓ 通过" : "✗ 未通过"}</span>
                        </div>
                        <div style={{ fontSize: "13px", color: "var(--text-normal)", marginBottom: "8px", fontStyle: "italic" }}>
                            "{attempt.answer.substring(0, 100)}{attempt.answer.length > 100 ? "..." : ""}"
                        </div>
                        <div style={{ fontSize: "12px", display: "flex", gap: "10px" }}>
                            <span>全面性: <strong>{attempt.result.comprehensiveness}</strong></span>
                            <span>深度: <strong>{attempt.result.depth}</strong></span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
