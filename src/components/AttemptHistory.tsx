import * as React from "react";
import { useState } from "react";
import { AttemptRecord } from "../types";
import { useTranslation } from "../i18n";

interface AttemptHistoryProps {
    attempts: AttemptRecord[];
    onDelete?: (id: string) => void;
}

const HistoryItem = ({ attempt, onDelete }: { attempt: AttemptRecord, onDelete?: (id: string) => void }) => {
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState(false);
    const [copied, setCopied] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);

    const timestamp = (() => {
        const d = typeof attempt.timestamp === "string" ? new Date(attempt.timestamp) : attempt.timestamp;
        return d instanceof Date && !isNaN(d.getTime()) 
            ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : "N/A";
    })();

    const handleCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        navigator.clipboard.writeText(attempt.answer);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onDelete) onDelete(attempt.id);
        setIsConfirming(false);
    };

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
                        {attempt.result.passed ? t("eval.passed") : t("eval.failed")}
                    </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {isConfirming ? (
                        <div style={{ display: "flex", gap: "4px" }}>
                            <button 
                                onClick={handleDelete}
                                style={{ fontSize: "10px", padding: "2px 6px", color: "white", background: "var(--text-error)", borderRadius: "4px", border: "none" }}
                            >
                                {t("history.confirmDelete")}
                            </button>
                            <button 
                                onClick={(e) => { e.stopPropagation(); setIsConfirming(false); }}
                                style={{ fontSize: "10px", padding: "2px 6px", color: "var(--text-muted)", background: "var(--background-secondary)", borderRadius: "4px", border: "none" }}
                            >
                                {t("history.cancel")}
                            </button>
                        </div>
                    ) : (
                        <span 
                            onClick={(e) => { e.stopPropagation(); setIsConfirming(true); }}
                            style={{ 
                                display: "flex", 
                                alignItems: "center", 
                                color: "var(--text-faint)",
                                padding: "4px",
                                borderRadius: "4px",
                                transition: "color 0.2s"
                            }}
                            className="history-delete-btn"
                        >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                        </span>
                    )}
                    
                    <span 
                        onClick={handleCopy}
                        style={{ 
                            fontSize: "0.65rem", 
                            color: copied ? "var(--text-success)" : "var(--text-faint)",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: "var(--background-secondary)",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px"
                        }}
                    >
                        {copied ? t("history.copied") : (
                            <>
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                                {t("history.copy")}
                            </>
                        )}
                    </span>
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
                            <div style={{ fontSize: "0.7rem", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "5px" }}>{t("history.suggestions")}</div>
                            <ul style={{ fontSize: "0.8rem", paddingLeft: "1.2rem", margin: 0, color: "var(--text-normal)" }}>
                                {attempt.result.deductions.map((d, i) => <li key={i} style={{ marginBottom: "4px" }}>{d}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            )}
            
            <div style={{ display: "flex", gap: "12px", borderTop: "1px solid var(--background-modifier-border)", paddingTop: "0.75rem" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {t("history.comprehensiveness")} <strong style={{ color: "var(--text-normal)" }}>{attempt.result.comprehensiveness}</strong>
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {t("history.depth")} <strong style={{ color: "var(--text-normal)" }}>{attempt.result.depth}</strong>
                </div>
            </div>
        </div>
    );
};

export const AttemptHistory = ({ attempts, onDelete }: AttemptHistoryProps) => {
    const { t } = useTranslation();
    if (attempts.length === 0) return null;

    return (
        <div className="feynman-history-section animate-fade-in" style={{ marginTop: "2rem" }}>
            <div className="feynman-header" style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "0.9rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", margin: 0 }}>
                    {t("history.title")}
                </h3>
                <span style={{ fontSize: "0.8rem", color: "var(--text-faint)" }}>({attempts.length})</span>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {attempts.map((attempt) => (
                    <HistoryItem key={attempt.id} attempt={attempt} onDelete={onDelete} />
                ))}
            </div>
        </div>
    );
};
