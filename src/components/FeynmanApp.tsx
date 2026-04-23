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
      <div className="feynman-container" style={{ 
        padding: '20px', 
        height: '100%', 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--background-primary)',
        color: 'var(--text-muted)'
      }}>
        <p>当前没有文件在读</p>
      </div>
    );
  }

  return (
    <div className="feynman-container" style={{ 
      padding: '20px', 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      background: 'var(--background-primary)',
      color: 'var(--text-normal)',
      overflowY: 'auto'
    }}>
      <h2 style={{ marginBottom: '20px', fontSize: '16px', fontWeight: '500', color: 'var(--text-accent)' }}>
        正在学习：{fileName}
      </h2>

      {/* Input Section */}
      <FeynmanInput onSubmit={handleSubmit} loading={loading} />

      {/* History Section */}
      <AttemptHistory attempts={attempts} />
    </div>
  );
};
