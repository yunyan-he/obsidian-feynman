import * as React from "react";
import { useState } from "react";
import { AttemptRecord } from "../types";

interface AttemptHistoryProps {
    attempts: AttemptRecord[];
}

const HistoryItem = ({ attempt }: { attempt: AttemptRecord }) => {
    const [expanded, setExpanded] = useState(false);

    const timestamp = (() => {
        const d = typeof attempt.timestamp === "string" ? new Date(attempt.timestamp) : attempt.timestamp;
        return d instanceof Date && !isNaN(d.getTime()) 
            ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : "N/A";
    })();

    return (
        <div 
            className={`history-item ${expanded ? 'expanded' : ''}`} 
            onClick={() => setExpanded(!expanded)}
            style={{ cursor: "pointer", transition: "all 0.2s ease" }}
        >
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
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-faint)" }}>{timestamp}</span>
                    <span style={{ 
                        fontSize: "10px", 
                        color: "var(--text-faint)", 
                        transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease"
                    }}>▼</span>
                </div>
            </div>
            
            <div style={{ 
                fontSize: "0.85rem", 
                color: "var(--text-muted)", 
                lineHeight: "1.5",
                marginBottom: "0.75rem",
                display: expanded ? "block" : "-webkit-box",
                WebkitLineClamp: expanded ? "unset" : 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                fontStyle: "italic",
                borderLeft: "2px solid var(--background-modifier-border)",
                paddingLeft: "10px"
            }}>
                "{attempt.answer}"
            </div>

            {expanded && (
                <div className="animate-fade-in" style={{ marginBottom: "1rem" }}>
                    <div style={{ 
                        fontSize: "0.85rem", 
                        color: "var(--text-normal)", 
                        background: "var(--background-secondary)",
                        padding: "8px",
                        borderRadius: "4px",
                        marginBottom: "10px"
                    }}>
                        {attempt.result.feedback}
                    </div>
                    
                    {attempt.result.deductions.length > 0 && (
                        <div style={{ padding: "0 5px" }}>
                            <div style={{ fontSize: "0.7rem", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "5px" }}>改进建议</div>
                            <ul style={{ fontSize: "0.8rem", paddingLeft: "1.2rem", margin: 0, color: "var(--text-normal)" }}>
                                {attempt.result.deductions.map((d, i) => <li key={i} style={{ marginBottom: "4px" }}>{d}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            )}
            
            <div style={{ display: "flex", gap: "12px", borderTop: "1px solid var(--background-modifier-border)", paddingTop: "0.75rem" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    全面性 <strong style={{ color: "var(--text-normal)" }}>{attempt.result.comprehensiveness}</strong>
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    深度 <strong style={{ color: "var(--text-normal)" }}>{attempt.result.depth}</strong>
                </div>
            </div>
        </div>
    );
};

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
                    <HistoryItem key={attempt.id} attempt={attempt} />
                ))}
            </div>
        </div>
    );
};
