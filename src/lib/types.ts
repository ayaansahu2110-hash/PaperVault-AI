import { defaultSubjects, type SubjectConfig } from "./subjects";
export type Subject = string;
export const subjects = defaultSubjects.map((c) => c.name);
export type Grade = 8 | 9 | 10 | 11 | 12;
export type Difficulty = "Easy" | "Medium" | "Hard";
export const blooms = [
  "Remember",
  "Understand",
  "Apply",
  "Analyze",
  "Evaluate",
] as const;
export type Bloom = (typeof blooms)[number];
export const questionTypes = [
  "MCQ",
  "Assertion-Reason",
  "Short",
  "Long",
  "Case-Study",
] as const;
export type QuestionType = (typeof questionTypes)[number];
export interface Learning {
  bloomLevel: Bloom;
  prerequisiteConcepts: string[];
  socraticHints: [string, string];
  assertionReason?: { assertion: string; reason: string };
  casePassage?: string;
  markingRubric?: string[];
}
export interface Extracted extends Partial<Learning> {
  originalText?: string;
  questionText: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  subject: Subject;
  chapter: string;
  topic: string;
  classLevel: Grade;
  marks: 1 | 2 | 3 | 4 | 5;
  difficulty: Difficulty;
  questionType: QuestionType;
  misconceptionHint: string;
  source: "uploaded";
}
export interface Question extends Learning {
  pyqTag?: string;
  bookSource?: string;
  difficultyTier?: import("./paperStyle").Tier;
  options?: string[];
  explanation?: string;
  source?: "uploaded" | "ai-generated";
  questionType: QuestionType;
  selected?: boolean;
  id: string;
  batchId: string;
  grade: Grade;
  subject: Subject;
  chapter: string;
  topic: string;
  concept: string;
  prompt: string;
  marks: number;
  difficulty: Difficulty;
  misconception: string;
  answer: string;
}
export interface Batch {
  id: string;
  name: string;
  kind: "pdf" | "image" | "voice" | "text";
  createdAt: string;
}
export interface Vault {
  subjects?: SubjectConfig[];
  curriculum?: 2;
  questions: Question[];
  batches: Batch[];
  active?: Exam;
  attempts?: Attempt[];
  demoDismissed?: boolean;
  studyHints?: Record<string, number>;
}
export interface Paper {
  subjectConfig?: SubjectConfig;
  style?: import("./paperStyle").PaperStyle;
  alternatives?: Record<number, Question>;
  title: string;
  questions: Question[];
  minutes: number;
  origin: string;
}
export interface Exam extends Paper {
  hints?: Record<number, number>;
  reviewHints?: Record<number, number>;
  id: string;
  started: number;
  answers: Record<number, string>;
  flags: number[];
  visited: number[];
  current: number;
  self: Record<number, number>;
}
export interface Attempt extends Exam {
  gradingMode?: "Gemini" | "OpenAI" | "Offline" | "Local fallback";
  elapsed: number;
  scores: number[];
  demo?: boolean;
  mastered?: number[];
}
