export interface EvalResult {
  comprehensiveness: number;
  depth: number;
  passed: boolean;
  feedback: string;
  deductions: string[];
  key_points?: string[];
  threshold: number;
}

export interface AttemptRecord {
  id: string;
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
  childTitles?: string[]; // Used for review steps to show what's being reviewed
}
