export interface EvalResult {
  comprehensiveness: number;
  depth: number;
  passed: boolean;
  feedback: string;
  deductions: string[];
  key_points?: string[];
  threshold: number;
}

export type EvaluationMode = "strict" | "gentle";

export interface AttemptRecord {
  id: string;
  stepId: string;
  timestamp: Date;
  answer: string;
  result: EvalResult;
}

export interface Step {
  id: string;
  title: string;
  type: "intro" | "unit" | "review";
  lineIndex?: number;
  endLine?: number;
  content?: string;
  isRootIntro?: boolean;
  childTitles?: string[]; // Human readable titles for UI
  childIds?: string[];    // IDs for programmatic lookup of key points
}
