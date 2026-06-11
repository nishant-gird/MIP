export interface AIResponse {
  action: 'followUp' | 'score';
  followUpQuestion?: string;
  reasoning?: string;
  score?: number;
  feedback?: string;
  strengths?: string[];
  improvements?: string[];
  ragUsed?: boolean;
  ragMetadata?: {
    similarQuestionCount: number;
    sampleAnswerCount: number;
    historicalStrengthCount: number;
    historicalWeaknessCount: number;
  };
}

export interface RAGContext {
  similarQuestions: Array<{
    id: string;
    content: string;
    expectedPoints: string[];
  }>;
  sampleAnswers: string[];
  historicalPatterns: {
    strengths: string[];
    weaknesses: string[];
    commonKeywords: string[];
  };
}

export interface EvaluationOptions {
  ragContext?: RAGContext;
  enhancedPrompt?: string;
}

export interface AIProvider {
  evaluateResponse(
    question: string,
    answer: string,
    options?: EvaluationOptions,
  ): Promise<AIResponse>;
  getName(): string;
}
