import * as React from "react";
import { useState } from "react";

interface FinishScreenProps {
    totalUnits: number;
    onRestart: () => void;
    onReview: () => void;
}

export const FinishScreen = ({ totalUnits, onRestart, onReview }: FinishScreenProps) => {
    const [showConfirm, setShowConfirm] = useState(false);

    return (
        <div className="feynman-container" style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
            <div className="feynman-panel animate-fade-in" style={{ padding: "3rem 2rem", maxWidth: "400px" }}>
                <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🏆</div>
                <h1 style={{ fontSize: "1.5rem", fontWeight: "800", marginBottom: "0.5rem" }}>出类拔萃！</h1>
                <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
                    您已成功完成了对该文档的费曼式深度学习，攻克了 <strong>{totalUnits}</strong> 个核心知识点。
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <button 
                        className="mod-cta" 
                        onClick={onReview}
                        style={{ padding: "12px", borderRadius: "8px", fontSize: "1rem", fontWeight: "600" }}
                    >
                        📖 回顾学习记录
                    </button>

                    {!showConfirm ? (
                        <button 
                            onClick={() => setShowConfirm(true)}
                            style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--background-modifier-border)" }}
                        >
                            🔄 重新开启学习
                        </button>
                    ) : (
                        <div className="animate-fade-in" style={{ 
                            background: "var(--background-secondary)", 
                            padding: "15px", 
                            borderRadius: "8px",
                            border: "1px solid var(--text-error)"
                        }}>
                            <div style={{ fontSize: "0.85rem", marginBottom: "10px", color: "var(--text-error)" }}>
                                确定要清除所有记录重新开始吗？
                            </div>
                            <div style={{ display: "flex", gap: "8px" }}>
                                <button 
                                    className="mod-warning" 
                                    onClick={onRestart}
                                    style={{ flex: 1, fontSize: "0.8rem", padding: "6px" }}
                                >
                                    确定清除
                                </button>
                                <button 
                                    onClick={() => setShowConfirm(false)}
                                    style={{ flex: 1, fontSize: "0.8rem", padding: "6px" }}
                                >
                                    取消
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
