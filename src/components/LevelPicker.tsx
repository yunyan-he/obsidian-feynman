import * as React from "react";
import { useState } from "react";
import { useTranslation } from "../i18n";

interface LevelPickerProps {
    stats: Record<number, number>;
    onConfirm: (level: number) => void;
}



export const LevelPicker = ({ stats, onConfirm }: LevelPickerProps) => {
    const { t } = useTranslation();
    const [chosen, setChosen] = useState<number | null>(null);

    const levels = Object.entries(stats)
        .sort(([a], [b]) => Number(a) - Number(b));

    return (
        <div className="feynman-panel animate-fade-in" style={{ padding: "2rem" }}>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>🏗️</div>
                <h2 style={{ fontSize: "1.2rem", fontWeight: "600", marginBottom: "0.5rem" }}>{t("picker.title")}</h2>
                <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                    {t("picker.desc")}
                </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "2rem" }}>
                {levels.map(([lvl, cnt]) => {
                    const level = Number(lvl);
                    const isSelected = chosen === level;
                    return (
                        <button
                            key={lvl}
                            onClick={() => setChosen(level)}
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: "12px 16px",
                                borderRadius: "8px",
                                border: `1px solid ${isSelected ? "var(--interactive-accent)" : "var(--background-modifier-border)"}`,
                                background: isSelected ? "var(--background-modifier-hover)" : "var(--background-primary)",
                                color: isSelected ? "var(--text-accent)" : "var(--text-normal)",
                                textAlign: "left",
                                transition: "all 0.2s ease",
                                cursor: "pointer"
                            }}
                        >
                            <span style={{ fontWeight: isSelected ? "600" : "400" }}>{t(`picker.h${level}` as any) || `H${level}`}</span>
                            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{t("picker.units", { cnt })}</span>
                        </button>
                    );
                })}
            </div>

            <button
                onClick={() => chosen !== null && onConfirm(chosen)}
                disabled={chosen === null}
                className="mod-cta"
                style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    fontWeight: "600",
                    opacity: chosen === null ? 0.5 : 1
                }}
            >
                {t("picker.start")}
            </button>
        </div>
    );
};
