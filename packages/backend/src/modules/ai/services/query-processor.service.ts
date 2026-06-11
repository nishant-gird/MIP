import { Injectable } from '@nestjs/common';
import { Question } from '@prisma/client';

export interface ProcessedEvaluationQuery {
  normalizedQuestion: string;
  normalizedAnswer: string;
  retrievalQuery: string;
  metadata: {
    role?: string;
    difficulty?: string;
    category?: string;
    answerLength: number;
    hasTechnicalKeywords: boolean;
  };
}

@Injectable()
export class QueryProcessorService {
  private readonly technicalKeywordPattern =
    /\b(?:algorithm|database|api|cache|server|client|network|security|performance|scalability|optimization|design|pattern|architecture|microservice|containerization|kubernetes|docker|rest|graphql|sql|nosql|distributed|concurrent|async|queue|index)\b/gi;

  process(
    question: string,
    answer: string,
    questionRecord?: Question,
  ): ProcessedEvaluationQuery {
    const normalizedQuestion = this.normalizeText(question);
    const normalizedAnswer = this.normalizeText(answer);
    const answerKeywords = this.extractTechnicalKeywords(normalizedAnswer);
    const questionKeywords = this.extractTechnicalKeywords(normalizedQuestion);
    const uniqueKeywords = Array.from(
      new Set([...questionKeywords, ...answerKeywords]),
    );

    return {
      normalizedQuestion,
      normalizedAnswer,
      retrievalQuery: [
        normalizedQuestion,
        questionRecord?.role ? `Role: ${questionRecord.role}` : undefined,
        questionRecord?.difficulty
          ? `Difficulty: ${questionRecord.difficulty}`
          : undefined,
        uniqueKeywords.length ? `Keywords: ${uniqueKeywords.join(', ')}` : undefined,
        normalizedAnswer ? `Candidate answer: ${normalizedAnswer}` : undefined,
      ]
        .filter(Boolean)
        .join('\n'),
      metadata: {
        role: questionRecord?.role,
        difficulty: questionRecord?.difficulty,
        category: questionRecord?.category,
        answerLength: normalizedAnswer.length,
        hasTechnicalKeywords: uniqueKeywords.length > 0,
      },
    };
  }

  private normalizeText(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
  }

  private extractTechnicalKeywords(text: string): string[] {
    const matches = text.match(this.technicalKeywordPattern);
    return matches
      ? Array.from(new Set(matches.map((match) => match.toLowerCase())))
      : [];
  }
}
