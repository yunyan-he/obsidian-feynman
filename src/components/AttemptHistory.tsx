import * as React from "react";
import { AttemptRecord } from "../types";

interface AttemptHistoryProps {
    attempts: AttemptRecord[];
}

export const AttemptHistory = ({ attempts }: AttemptHistoryProps) => {
    if (attempts.length === 0) return null;

    return (
        <div className="feynman-history-section animate-fade-in" style={{ marginTop: "2rem" }}>
            <div className="feynman-header" style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "0.9rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", margin: 0 }}>
                    历史记录
                </h3>
                <span style={{ fontSize: "0.8rem", color: "var(--text-faint)" }}>({attempts.length})</span>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {attempts.map((attempt) => (
                    <div key={attempt.id} className="history-item">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <span style={{ 
                                    width: "8px", 
                                    height: "8px", 
                                    borderRadius: "50%", 
                                    background: attempt.result.passed ? "var(--text-success)" : "var(--text-error)" 
                                }} />
                                <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-normal)" }}>
                                    {attempt.result.passed ? "已通过" : "未通过"}
                                </span>
                            </div>
                            <span style={{ fontSize: "0.7rem", color: "var(--text-faint)" }}>
                                {(() => {
                                    const d = typeof attempt.timestamp === "string" ? new Date(attempt.timestamp) : attempt.timestamp;
                                    return d instanceof Date && !isNaN(d.getTime()) 
                                        ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                        : "N/A";
                                })()}
                            </span>
                        </div>
                        
                        <div style={{ 
                            fontSize: "0.85rem", 
                            color: "var(--text-muted)", 
                            lineHeight: "1.5",
                            marginBottom: "0.75rem",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                            fontStyle: "italic"
                        }}>
                            "{attempt.answer}"
                        </div>
                        
                        <div style={{ display: "flex", gap: "12px", borderTop: "1px solid var(--background-modifier-border)", paddingTop: "0.75rem" }}>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                                全面性 <strong style={{ color: "var(--text-normal)" }}>{attempt.result.comprehensiveness}</strong>
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                                深度 <strong style={{ color: "var(--text-normal)" }}>{attempt.result.depth}</strong>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
