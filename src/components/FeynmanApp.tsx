import * as React from "react";
import { useState } from "react";
import { FeynmanInput } from "./FeynmanInput";
import { AttemptHistory } from "./AttemptHistory";
import { EvalResult, AttemptRecord } from "../types";

interface FeynmanAppProps {
  fileName: string | null;
}

export const FeynmanApp = ({ fileName }: FeynmanAppProps) => {
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (answer: string): Promise<EvalResult> => {
    setLoading(true);
    
    // Mock evaluation logic
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const mockResult: EvalResult = {
        comprehensiveness: 7.5,
        depth: 6.8,
        passed: true,
        feedback: "这是一个非常好的理解！你准确地抓住了核心概念。",
        deductions: [],
        threshold: 6.0
    };

    const newAttempt: AttemptRecord = {
        id: Date.now().toString(),
        timestamp: new Date(),
        answer,
        result: mockResult
    };

    setAttempts(prev => [newAttempt, ...prev]);
    setLoading(false);
    return mockResult;
  };

  if (!fileName) {
    return (
      <div className="feynman-container" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
        <div className="feynman-panel animate-fade-in" style={{ padding: '3rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1.5rem' }}>📖</div>
          <h2 style={{ color: 'var(--text-normal)', marginBottom: '0.5rem' }}>准备开始学习？</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>在左侧打开一个 Markdown 笔记，我将陪你一起深入理解其中的知识。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="feynman-container">
      <div className="feynman-header animate-fade-in">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span style={{ fontSize: "1.2rem" }}>🎯</span>
            <h2 style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>Current Mission</h2>
        </div>
        <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-normal)" }}>
            {fileName}
        </div>
      </div>

      <div className="animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <FeynmanInput onSubmit={handleSubmit} loading={loading} />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
        <AttemptHistory attempts={attempts} />
      </div>
    </div>
  );
};
