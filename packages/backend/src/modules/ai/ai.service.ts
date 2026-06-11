import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SarvamAIProvider } from './providers/sarvam.provider';
import { AnthropicAIProvider } from './providers/anthropic.provider';
import { OpenAIProvider } from './providers/openai.provider';
import {
  AIProvider,
  AIResponse,
  RAGContext,
} from './interfaces/ai-provider.interface';
import { RetrievalService } from './services/retrieval.service';
import { PrismaService } from '../../prisma/prisma.service';
import { QueryProcessorService } from './services/query-processor.service';

@Injectable()
export class AIService {
  private activeProvider: AIProvider;
  private providers: Map<string, AIProvider> = new Map();

  constructor(
    private configService: ConfigService,
    private sarvamProvider: SarvamAIProvider,
    private anthropicProvider: AnthropicAIProvider,
    private openaiProvider: OpenAIProvider,
    private retrievalService: RetrievalService,
    private prisma: PrismaService,
    private queryProcessor: QueryProcessorService,
  ) {
    this.initializeProviders();
  }

  private initializeProviders() {
    this.providers.set('sarvam', this.sarvamProvider);
    this.providers.set('anthropic', this.anthropicProvider);
    this.providers.set('openai', this.openaiProvider);

    const activeProvider =
      this.configService.get<string>('AI_PROVIDER') || 'sarvam';

    const provider = this.providers.get(activeProvider);
    if (!provider) {
      console.error(
        `Unknown AI provider: ${activeProvider}. Using sarvam as fallback`,
      );
      this.activeProvider = this.sarvamProvider;
      return;
    }

    this.activeProvider = provider;
    console.log(`AI Service initialized with provider: ${activeProvider}`);
  }

  async evaluateResponse(
    question: string,
    answer: string,
    questionId?: string,
  ): Promise<AIResponse> {
    console.log(`Evaluating with ${this.activeProvider.getName()} provider`);

    let processedQuery = this.queryProcessor.process(question, answer);
    let ragContext: RAGContext | undefined;
    let enhancedPrompt: string | undefined;

    if (questionId) {
      try {
        const questionRecord = await this.prisma.question.findUnique({
          where: { id: questionId },
        });

        if (questionRecord) {
          processedQuery = this.queryProcessor.process(
            question,
            answer,
            questionRecord,
          );
        }

        if (questionRecord && questionRecord.embedding) {
          ragContext = await this.retrievalService.getContextForEvaluation(
            questionRecord,
            answer,
            processedQuery.retrievalQuery,
          );

          enhancedPrompt = this.buildEnhancedPrompt(question, ragContext);
          console.log('Using RAG-enhanced evaluation context');
        }
      } catch (error) {
        console.warn('Could not retrieve RAG context for evaluation:', error);
      }
    }

    const result = await this.activeProvider.evaluateResponse(
      processedQuery.normalizedQuestion,
      processedQuery.normalizedAnswer,
      {
        ragContext,
        enhancedPrompt,
      },
    );

    return {
      ...result,
      ragUsed: Boolean(ragContext),
      ragMetadata: ragContext
        ? {
            similarQuestionCount: ragContext.similarQuestions.length,
            sampleAnswerCount: ragContext.sampleAnswers.length,
            historicalStrengthCount:
              ragContext.historicalPatterns.strengths.length,
            historicalWeaknessCount:
              ragContext.historicalPatterns.weaknesses.length,
          }
        : undefined,
    };
  }

  private buildEnhancedPrompt(
    question: string,
    context: RAGContext,
  ): string {
    return `You are an expert technical interviewer evaluating a candidate.

QUESTION: ${question}

CONTEXT FROM SIMILAR INTERVIEWS:
- Similar questions: ${context.similarQuestions.map((q) => q.content).join('; ')}
- Expected answer points: ${context.similarQuestions[0]?.expectedPoints.join('; ') || 'N/A'}
- Sample strong answers: ${context.sampleAnswers.join('; ')}
- Common strengths: ${context.historicalPatterns.strengths.join('; ')}
- Common weaknesses: ${context.historicalPatterns.weaknesses.join('; ')}
- Common keywords: ${context.historicalPatterns.commonKeywords.join(', ')}

Use this context to evaluate coverage of expected points, compare against strong answer patterns, and identify gaps.`;
  }

  switchProvider(providerName: string): void {
    const provider = this.providers.get(providerName);
    if (!provider) {
      throw new Error(`Unknown AI provider: ${providerName}`);
    }
    this.activeProvider = provider;
    console.log(`Switched to AI provider: ${providerName}`);
  }

  getActiveProvider(): string {
    return this.activeProvider.getName();
  }

  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}
