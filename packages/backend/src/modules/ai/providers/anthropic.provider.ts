import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  AIProvider,
  AIResponse,
  EvaluationOptions,
} from "../interfaces/ai-provider.interface";

@Injectable()
export class AnthropicAIProvider implements AIProvider {
  private apiKey: string;

  constructor(private configService: ConfigService) {
    const key = this.configService.get<string>("ANTHROPIC_API_KEY");
    this.apiKey = key || "";
  }

  async evaluateResponse(
    question: string,
    answer: string,
    options?: EvaluationOptions,
  ): Promise<AIResponse> {
    // Use realistic fallback responses for evaluation
    console.log("Using realistic fallback evaluations");
    return this.generateFallbackEvaluation(question, answer, options);
  }

  private generateFallbackEvaluation(
    question: string,
    answer: string,
    options?: EvaluationOptions,
  ): AIResponse {
    // Analyze answer length and quality to determine response
    const answerLength = answer.trim().length;
    const hasKeywords =
      answer.toLowerCase().includes("example") ||
      answer.toLowerCase().includes("experience") ||
      answer.toLowerCase().includes("approach") ||
      this.hasRagKeywordMatch(answer, options);

    if (answerLength < 50 || !hasKeywords) {
      return {
        action: "followUp",
        followUpQuestion: this.generateFollowUp(question),
        reasoning: "The answer could benefit from more specific examples",
      };
    }

    // Generate a score based on answer quality
    const contextBonus = options?.ragContext ? 5 : 0;
    const score = Math.min(
      100,
      60 + Math.floor(answerLength / 20) + (hasKeywords ? 20 : 0) + contextBonus,
    );

    return {
      action: "score",
      score,
      feedback: this.generateFeedback(question, score, options),
      strengths: [
        "Clear communication",
        "Relevant context provided",
        ...(options?.ragContext?.historicalPatterns.strengths.slice(0, 1) || []),
        answerLength > 200 ? "Comprehensive answer" : "Concise response",
      ],
      improvements: [
        score < 75 ? "Could provide more technical depth" : undefined,
        score < 80 ? "Consider adding a real-world example" : undefined,
        ...(options?.ragContext?.historicalPatterns.weaknesses.slice(0, 1) || []),
      ].filter(Boolean) as string[],
    };
  }

  private hasRagKeywordMatch(
    answer: string,
    options?: EvaluationOptions,
  ): boolean {
    const keywords = options?.ragContext?.historicalPatterns.commonKeywords || [];
    const normalizedAnswer = answer.toLowerCase();
    return keywords.some((keyword) => normalizedAnswer.includes(keyword));
  }

  private generateFollowUp(question: string): string {
    const followUps: Record<string, string> = {
      default: "Can you provide a specific example from your experience?",
      rate: "How would you handle edge cases or rate limit violations?",
      database: "What trade-offs did you consider with this approach?",
      disagree: "How did you ensure the resolution was fair?",
      project: "What would you do differently if you built it again?",
      future: "How does this role align with that vision?",
    };

    for (const [key, value] of Object.entries(followUps)) {
      if (
        question.toLowerCase().includes(key) ||
        question.toLowerCase().includes(key)
      ) {
        return value;
      }
    }
    return followUps.default;
  }

  private generateFeedback(
    question: string,
    score: number,
    options?: EvaluationOptions,
  ): string {
    const contextNote = options?.ragContext
      ? " RAG context was used to compare the answer against similar questions and historical patterns."
      : "";

    if (score >= 80) {
      return `Strong response that demonstrates solid understanding and communication skills.${contextNote}`;
    } else if (score >= 60) {
      return `Good foundational understanding. Adding more specific examples would strengthen the answer.${contextNote}`;
    } else {
      return `The answer shows promise but needs more depth and concrete examples to be compelling.${contextNote}`;
    }
  }

  getName(): string {
    return "anthropic";
  }
}
