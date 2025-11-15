
export interface JobRole {
  id: string;
  title: string;
  icon: string;
  description: string;
}

export interface Question {
  id: number | string;
  text: string;
  category: "technical" | "behavioral" | "situational";
}

export interface Feedback {
  relevance: number;
  clarity: number;
  confidence: number;
  suggestions: string[];
  tone: "confident" | "neutral" | "uncertain";
  overall: number;
  possiblyAI?: boolean;
  aiConfidence?: number; // 0-100 confidence score
  aiAnalysis?: {
    indicators: string[];
    humanSignals: string[];
    structureScore: number;
    vocabularyScore: number;
    naturalnessScore: number;
  };
}

export interface Answer {
  questionId: number | string;
  text: string;
  feedback?: Feedback;
}

export interface ResumeData {
  fileName: string;
  uploadDate: string;
  parsedData: {
    name?: string;
    email?: string;
    phone?: string;
    skills: string[];
    experience: string[];
    education: string[];
    certifications: string[];
    totalExperienceYears?: number;
  };
  atsScore: number;
  atsAnalysis: {
    matchedSkills: string[];
    missingSkills: string[];
    experienceMatch: number;
    educationMatch: number;
    overallMatch: number;
  };
}

export interface InterviewSession {
  id: string;
  roleId: string;
  roleName: string;
  date: string;
  userEmail?: string;
  questions: Question[];
  answers: Answer[];
  completed: boolean;
  score?: number;
  feedback?: string;
  selected?: boolean;
  messageGenerated?: boolean;
  aborted?: boolean;
  abortReason?: string;
  aiDetectionCount?: number;
  resume?: ResumeData;
}

// Utility types and helpers for type safety
export type FeedbackTone = "confident" | "neutral" | "uncertain";

export const ensureValidTone = (tone: string): FeedbackTone => {
  if (tone === "confident" || tone === "uncertain") {
    return tone;
  }
  return "neutral"; // Default fallback
};

// Interview outcome based on score
export type InterviewOutcome = "passed" | "conditionalPass" | "failed";

export const getInterviewOutcome = (score: number): InterviewOutcome => {
  if (score >= 6) return "passed";
  if (score >= 4) return "conditionalPass";
  return "failed";
};
