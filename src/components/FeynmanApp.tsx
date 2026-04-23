import * as React from "react";
import { useState, useEffect } from "react";
import { FeynmanInput } from "./FeynmanInput";
import { AttemptHistory } from "./AttemptHistory";
import { LevelPicker } from "./LevelPicker";
import { EvalResult, AttemptRecord, Step } from "../types";
import { HeadingNode } from "../parser/MarkdownParser";
import { Heading } from "../parser/UnitSelector";

interface FeynmanAppProps {
  fileName: string | null;
  steps: Step[];
  tree: HeadingNode[];
  headings: Heading[];
}

const TreeView = ({ nodes, depth = 0 }: { nodes: HeadingNode[], depth?: number }) => {
    return (
        <div style={{ marginLeft: depth > 0 ? "15px" : "0", borderLeft: depth > 0 ? "1px solid var(--background-modifier-border)" : "none", paddingLeft: "10px" }}>
            {nodes.map(node => (
                <div key={node.id} style={{ marginBottom: "5px" }}>
                    <div style={{ fontSize: "12px", color: "var(--text-normal)" }}>
                        <span style={{ color: "var(--text-muted)", marginRight: "5px" }}>H{node.level}</span>
                        {node.title}
                    </div>
                    {node.children.length > 0 && <TreeView nodes={node.children} depth={depth + 1} />}
                </div>
            ))}
        </div>
    );
};

export const FeynmanApp = ({ fileName, steps, tree, headings }: FeynmanAppProps) => {
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showTree, setShowTree] = useState(false);
  const [chosenLevel, setChosenLevel] = useState<number | null>(null);

  useEffect(() => {
    setChosenLevel(null);
    setAttempts([]);
  }, [fileName]);

  const levelStats = headings.reduce((acc, h) => {
    acc[h.level] = (acc[h.level] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  const handleSubmit = async (answer: string): Promise<EvalResult> => {
    setLoading(true);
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

  if (chosenLevel === null && headings.length > 0) {
    return (
        <div className="feynman-container">
            <div className="feynman-header animate-fade-in">
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{ fontSize: "1.2rem" }}>🎯</span>
                    <h2 style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>Setup</h2>
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-normal)" }}>{fileName}</div>
            </div>
            <LevelPicker stats={levelStats} onConfirm={setChosenLevel} />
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-normal)" }}>
                {fileName}
            </div>
            <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                <button 
                    onClick={() => setChosenLevel(null)}
                    style={{ fontSize: "0.6rem", padding: "2px 6px", borderRadius: "4px" }}
                >
                    Level: H{chosenLevel}
                </button>
                <button 
                    onClick={() => setShowTree(!showTree)}
                    style={{ fontSize: "0.6rem", padding: "2px 6px", borderRadius: "4px" }}
                >
                    {showTree ? "Hide Tree" : "Debug Tree"}
                </button>
            </div>
        </div>
      </div>

      {showTree && (
        <div className="feynman-panel animate-fade-in" style={{ fontSize: "0.8rem", background: "var(--background-secondary)" }}>
            <div style={{ fontWeight: "600", marginBottom: "10px", color: "var(--text-muted)" }}>Parsed Heading Tree:</div>
            <TreeView nodes={tree} />
        </div>
      )}

      <div className="animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <FeynmanInput onSubmit={handleSubmit} loading={loading} />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
        <AttemptHistory attempts={attempts} />
      </div>
    </div>
  );
};
