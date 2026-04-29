import * as React from "react";
import { useState } from "react";
import { useTranslation } from "../i18n";

interface FinishScreenProps {
    totalUnits: number;
    onRestart: (mode: "archive" | "clear") => void;
    onReview: () => void;
}

export const FinishScreen = ({ totalUnits, onRestart, onReview }: FinishScreenProps) => {
    const { t } = useTranslation();
    const [showConfirm, setShowConfirm] = useState(false);

    return (
        <div className="feynman-container" style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
            <div className="feynman-panel animate-fade-in" style={{ padding: "3rem 2rem", maxWidth: "400px" }}>
                <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🏆</div>
                <h1 style={{ fontSize: "1.5rem", fontWeight: "800", marginBottom: "0.5rem" }}>{t("finish.title")}</h1>
                <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
                    {t("finish.desc")}<strong>{totalUnits}</strong>{t("finish.units")}
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <button 
                        className="mod-cta" 
                        onClick={onReview}
                        style={{ padding: "12px", borderRadius: "8px", fontSize: "1rem", fontWeight: "600" }}
                    >
                        {t("finish.review")}
                    </button>

                    {!showConfirm ? (
                        <button 
                            onClick={() => setShowConfirm(true)}
                            style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--background-modifier-border)" }}
                        >
                            {t("finish.restart")}
                        </button>
                    ) : (
                        <div className="animate-fade-in" style={{ 
                            background: "var(--background-secondary)", 
                            padding: "15px", 
                            borderRadius: "8px",
                            border: "1px solid var(--interactive-accent)"
                        }}>
                            <div style={{ fontSize: "0.85rem", marginBottom: "10px", color: "var(--text-normal)" }}>
                                {t("finish.restartConfirm")}
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                <button 
                                    className="mod-cta" 
                                    onClick={() => onRestart("archive")}
                                    style={{ fontSize: "0.8rem", padding: "8px" }}
                                >
                                    {t("finish.archive")}
                                </button>
                                <button 
                                    className="mod-warning" 
                                    onClick={() => onRestart("clear")}
                                    style={{ fontSize: "0.8rem", padding: "8px" }}
                                >
                                    {t("finish.clear")}
                                </button>
                                <button 
                                    onClick={() => setShowConfirm(false)}
                                    style={{ fontSize: "0.8rem", padding: "8px", background: "transparent", border: "none" }}
                                >
                                    {t("history.cancel")}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
