import * as React from "react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { FeynmanInput } from "./FeynmanInput";
import { AttemptHistory } from "./AttemptHistory";
import { LevelPicker } from "./LevelPicker";
import { StepNavigator } from "./StepNavigator";
import { FinishScreen } from "./FinishScreen";
import { EvalResult, AttemptRecord, Step, EvaluationMode } from "../types";
import { HeadingNode } from "../parser/MarkdownParser";
import { Heading, UnitSelector } from "../parser/UnitSelector";
import { LLMClient, LLMSettings } from "../api/LLMClient";
import { ProjectState } from "../main";
import { I18nProvider, useTranslation } from "../i18n";

interface FeynmanAppProps {
  fileName: string | null;
  steps: Step[];
  tree: HeadingNode[];
  headings: Heading[];
  contentMap: Record<string, string>;
  onStepChange?: (step: Step) => void;
  settings: LLMSettings;
  isEnabled: boolean;
  initialState?: ProjectState | null;
  onSaveState?: (state: ProjectState) => void;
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

export const FeynmanAppContent = ({ fileName, steps: initialSteps, tree, headings, contentMap, onStepChange, settings, isEnabled, initialState, onSaveState }: FeynmanAppProps) => {
  const { t } = useTranslation();
  console.log("Feynman [App Render]:", { fileName, currentStepIndex: initialState?.currentStepIndex });

  // Convert string timestamps back to Date objects if needed
  const processedInitialAttempts = useMemo(() => {
    if (!initialState?.attempts) return [];
    return initialState.attempts.map(a => ({
        ...a,
        timestamp: typeof a.timestamp === "string" ? new Date(a.timestamp) : a.timestamp
    }));
  }, [initialState]);

  const [attempts, setAttempts] = useState<AttemptRecord[]>(processedInitialAttempts);
  const [unitKeyPoints, setUnitKeyPoints] = useState<Record<string, string[]>>(initialState?.unitKeyPoints || {});
  const [archives, setArchives] = useState<{ date: number, attempts: AttemptRecord[] }[]>(initialState?.archives || []);
  const [loading, setLoading] = useState(false);
  const [showTree, setShowTree] = useState(false);
  const [chosenLevel, setChosenLevel] = useState<number | null>(initialState?.chosenLevel ?? null);
  const [currentStepIndex, setCurrentStepIndex] = useState(initialState?.currentStepIndex || 0);
  const [clearedSteps, setClearedSteps] = useState(initialState?.clearedSteps || 0);
  const [isFinished, setIsFinished] = useState(false);
  const [evaluationMode, setEvaluationMode] = useState<EvaluationMode>(initialState?.evaluationMode || "gentle");

  const isInitialMount = React.useRef(true);

  // Dynamically calculate steps based on chosenLevel
  const steps = useMemo(() => {
    if (chosenLevel === null) return [];
    return UnitSelector.buildSequence(headings, contentMap, chosenLevel);
  }, [headings, contentMap, chosenLevel]);

  // Persist state whenever it changes
  useEffect(() => {
    if (isInitialMount.current) {
        isInitialMount.current = false;
        return;
    }

    // Only save if a level has been chosen - this prevents overwriting with empty defaults
    if (chosenLevel === null) return;

    const timer = setTimeout(() => {
        if (onSaveState) {
            onSaveState({
                attempts,
                chosenLevel,
                currentStepIndex,
                clearedSteps,
                unitKeyPoints,
                archives,
                evaluationMode,
                lastUpdated: Date.now()
            });
        }
    }, 500); // Debounce saves

    return () => clearTimeout(timer);
  }, [attempts, chosenLevel, currentStepIndex, clearedSteps, unitKeyPoints, archives, evaluationMode]);

  useEffect(() => {
    if (!isFinished && steps.length > 0 && onStepChange) {
        const currentStep = steps[currentStepIndex];
        if (currentStep) {
            onStepChange(currentStep);
        }
    }
  }, [currentStepIndex, steps, onStepChange, isFinished]);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
    } else {
        setIsFinished(true);
    }
  };

  const handleRestart = (mode: "archive" | "clear") => {
    if (mode === "archive" && attempts.length > 0) {
        setArchives(prev => [{ date: Date.now(), attempts }, ...prev]);
    }
    
    setAttempts([]);
    setCurrentStepIndex(0);
    setClearedSteps(0);
    setIsFinished(false);
    setUnitKeyPoints({});
  };

  const handleReview = () => {
    setCurrentStepIndex(0);
    setIsFinished(false);
  };

  const handleSkip = () => {
    const currentStep = steps[currentStepIndex];
    if (!currentStep || loading) return;

    setLoading(true);
    const skipResult: EvalResult = {
        comprehensiveness: 10,
        depth: 10,
        passed: true,
        feedback: t("eval.skipReason"),
        deductions: [],
        threshold: LLMClient.THRESHOLD
    };

    const newAttempt: AttemptRecord = {
        id: Date.now().toString(),
        stepId: currentStep.id,
        timestamp: new Date(),
        answer: t("eval.skipAnswer"),
        result: skipResult
    };

    setAttempts(prev => [newAttempt, ...prev]);
    setClearedSteps(prev => Math.max(prev, currentStepIndex + 1));
    handleNext();
    setLoading(false);
  };

  const handleDeleteAttempt = (id: string) => {
    setAttempts(prev => prev.filter(a => a.id !== id));
  };

  const handleSubmit = async (answer: string): Promise<EvalResult> => {
// ...
    setLoading(true);
    const currentStep = steps[currentStepIndex];
    
    // Aggregate key points for review if applicable
    let aggregatedKeyPoints: string[] = [];
    if (currentStep.type === "review" && currentStep.childIds) {
        currentStep.childIds.forEach(cid => {
            const points = unitKeyPoints[cid];
            if (points) aggregatedKeyPoints.push(...points);
        });
        // Remove duplicates
        aggregatedKeyPoints = Array.from(new Set(aggregatedKeyPoints));
    }

    try {
        const result = await LLMClient.evaluate(
            settings,
            currentStep.title,
            currentStep.content || "",
            answer,
            currentStep.type === "review",
            aggregatedKeyPoints.length > 0 ? aggregatedKeyPoints : undefined,
            evaluationMode
        );

        const newAttempt: AttemptRecord = {
            id: Date.now().toString(),
            stepId: currentStep.id,
            timestamp: new Date(),
            answer,
            result
        };

        setAttempts(prev => [newAttempt, ...prev]);

        // If successful and returned key points, save them for this unit
        if (result.passed && result.key_points && result.key_points.length > 0) {
            setUnitKeyPoints(prev => ({
                ...prev,
                [currentStep.id]: result.key_points!
            }));
        }

        if (result.passed) {
            setClearedSteps(prev => Math.max(prev, currentStepIndex + 1));
        }

        setLoading(false);
        return result;
    } catch (error) {
        console.error("Feynman Submit Error:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        const errorResult: EvalResult = {
            comprehensiveness: 0,
            depth: 0,
            passed: false,
            feedback: `${t("eval.error")}${errorMessage}`,
            deductions: [],
            threshold: LLMClient.THRESHOLD
        };
        setLoading(false);
        return errorResult;
    }
  };

  if (!fileName || !isEnabled) {
    return (
      <div className="feynman-container" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
        <div className="feynman-panel animate-fade-in" style={{ padding: '3rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1.5rem' }}>📖</div>
          <h2 style={{ color: 'var(--text-normal)', marginBottom: '0.5rem' }}>{t("setup.welcome")}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.5' }}>
            {!fileName ? t("setup.desc") : t("setup.notEnabled")}
          </p>
        </div>
      </div>
    );
  }

  const levelStats = headings.reduce((acc, h) => {
    acc[h.level] = (acc[h.level] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  if (chosenLevel === null && headings.length > 0) {
    return (
        <div className="feynman-container">
            <div className="feynman-header animate-fade-in">
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{ fontSize: "1.2rem" }}>🎯</span>
                    <h2 style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>{t("setup.title")}</h2>
                </div>
                <div style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--text-normal)" }}>{fileName}</div>
            </div>
            <LevelPicker stats={levelStats} onConfirm={setChosenLevel} />
        </div>
    );
  }

  if (isFinished) {
    return (
        <FinishScreen 
            totalUnits={steps.filter(s => s.type === 'unit').length}
            onRestart={handleRestart}
            onReview={handleReview}
        />
    );
  }

  return (
    <div className="feynman-container">
      <div className="feynman-header animate-fade-in">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span style={{ fontSize: "1.2rem" }}>🎯</span>
            <h2 style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)" }}>{t("app.mission")}</h2>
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
                    {t("app.level")}{chosenLevel}
                </button>
                <button 
                    onClick={() => setShowTree(!showTree)}
                    style={{ fontSize: "0.6rem", padding: "2px 6px", borderRadius: "4px" }}
                >
                    {showTree ? t("app.hideTree") : t("app.debugTree")}
                </button>
            </div>
        </div>
      </div>

      {showTree && (
        <div className="feynman-panel animate-fade-in" style={{ fontSize: "0.8rem", background: "var(--background-secondary)" }}>
            <div style={{ fontWeight: "600", marginBottom: "10px", color: "var(--text-muted)" }}>{t("app.treeTitle")}</div>
            <TreeView nodes={tree} />
        </div>
      )}

      <div className="animate-fade-in" style={{ animationDelay: "0.1s", display: "flex", flexDirection: "column", gap: "1rem" }}>
        <StepNavigator 
            current={currentStepIndex}
            total={steps.length}
            onNext={handleNext}
            onPrev={() => setCurrentStepIndex(prev => Math.max(0, prev - 1))}
            canNext={true} // Always allow next, will trigger finish if at end
            canPrev={currentStepIndex > 0}
        />

        <div className="feynman-panel" style={{ borderLeft: "4px solid var(--interactive-accent)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)" }}>
                    {steps[currentStepIndex]?.type === "intro" ? t("step.intro") : 
                     steps[currentStepIndex]?.type === "review" ? t("step.review") : t("step.unit")}
                </div>
            </div>
            <div style={{ fontWeight: "700", fontSize: "1rem", marginBottom: "8px" }}>
                {steps[currentStepIndex]?.title || t("step.noTitle")}
            </div>
            
            {steps[currentStepIndex]?.type === "review" && steps[currentStepIndex]?.childTitles && (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", borderTop: "1px solid var(--background-modifier-border)", paddingTop: "8px" }}>
                    {t("step.includes")}{steps[currentStepIndex].childTitles?.join("、")}
                </div>
            )}
        </div>

        <FeynmanInput 
            key={steps[currentStepIndex]?.id || currentStepIndex}
            onSubmit={handleSubmit} 
            onSkip={handleSkip}
            mode={evaluationMode}
            onModeChange={setEvaluationMode}
            failedAttempts={attempts.filter(a => a.stepId === steps[currentStepIndex]?.id && !a.result.passed).length}
            loading={loading} 
            placeholder={
                steps[currentStepIndex]?.type === "intro" ? t("input.placeholder.intro") :
                steps[currentStepIndex]?.type === "review" ? t("input.placeholder.review", { title: steps[currentStepIndex]?.title || "" }) :
                t("input.placeholder.default")
            }
        />
      </div>

      <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
        <AttemptHistory 
            attempts={attempts.filter(a => {
                const currentStepId = steps[currentStepIndex]?.id;
                const match = currentStepId && a.stepId === currentStepId;
                if (match) {
                    console.log(`Feynman [History]: Match found for step ${currentStepId}`);
                }
                return match;
            })} 
            onDelete={handleDeleteAttempt} 
        />
      </div>
      {(() => {
          console.log("Feynman [Debug Render]:", {
              currentStepIndex,
              currentStepId: steps[currentStepIndex]?.id,
              totalAttempts: attempts.length,
              filteredCount: attempts.filter(a => steps[currentStepIndex]?.id && a.stepId === steps[currentStepIndex]?.id).length
          });
          return null;
      })()}
    </div>
  );
};

export const FeynmanApp = (props: FeynmanAppProps) => {
    // We get the language from settings. Note that any changes to settings.language
    // should trigger a re-render from the parent ItemView.
    // The language is defined in settings, but settings type is generic 'any' in views right now.
    // Cast it safely:
    const language = (props.settings as any).language || "en";
    
    return (
        <I18nProvider language={language}>
            <FeynmanAppContent {...props} />
        </I18nProvider>
    );
};
