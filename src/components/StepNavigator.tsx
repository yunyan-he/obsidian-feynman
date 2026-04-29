import * as React from "react";
import { useTranslation } from "../i18n";

interface StepNavigatorProps {
    current: number;
    total: number;
    onNext: () => void;
    onPrev: () => void;
    canNext: boolean;
    canPrev: boolean;
}

export const StepNavigator = ({ current, total, onNext, onPrev, canNext, canPrev }: StepNavigatorProps) => {
    const { t } = useTranslation();
    const progress = Math.round(((current + 1) / total) * 100);

    return (
        <div className="feynman-panel animate-fade-in" style={{ 
            display: "flex", 
            flexDirection: "column", 
            gap: "12px",
            padding: "1rem"
        }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-muted)" }}>
                    {t("nav.step", { current: current + 1, total })}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-accent)", fontWeight: "600" }}>
                    {t("nav.explored", { progress })}
                </div>
            </div>
            
            <div style={{ height: "4px", background: "var(--background-modifier-border)", borderRadius: "2px", overflow: "hidden" }}>
                <div style={{ 
                    height: "100%", 
                    width: `${progress}%`, 
                    background: "var(--interactive-accent)",
                    transition: "width 0.5s ease"
                }} />
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "5px" }}>
                <button 
                    onClick={onPrev} 
                    disabled={!canPrev}
                    style={{ flex: 1, padding: "8px", borderRadius: "6px" }}
                >
                    {t("nav.prev")}
                </button>
                <button 
                    onClick={onNext} 
                    disabled={!canNext}
                    className="mod-cta"
                    style={{ flex: 1, padding: "8px", borderRadius: "6px" }}
                >
                    {t("nav.next")}
                </button>
            </div>
        </div>
    );
};
