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
}
