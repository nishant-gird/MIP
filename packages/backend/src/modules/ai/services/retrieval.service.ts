import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Question } from '@prisma/client';
import { EmbeddingService } from './embedding.service';
import { RAGContext } from '../interfaces/ai-provider.interface';
import { QuestionVectorStoreService } from './question-vector-store.service';

@Injectable()
export class RetrievalService {
  constructor(
    private prisma: PrismaService,
    private embeddingService: EmbeddingService,
    private questionVectorStore: QuestionVectorStoreService,
  ) {}

  async findSimilarQuestions(
    question: string,
    role: string,
    limit: number = 3,
  ): Promise<Question[]> {
    const questionEmbedding = await this.embeddingService.generateEmbedding(
      question,
    );

    const questionsWithScores =
      await this.questionVectorStore.searchSimilarQuestions(
        role,
        questionEmbedding,
        limit,
      );

    return questionsWithScores;
  }

  async getContextForEvaluation(
    question: Question,
    candidateAnswer: string,
    retrievalQuery?: string,
  ): Promise<RAGContext> {
    const similarQuestions = await this.findSimilarQuestions(
      retrievalQuery || `${question.content}\n${candidateAnswer}`,
      question.role,
      3,
    );

    const expectedPointsArrays = similarQuestions.map((q) =>
      q.expectedPoints
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => line.trim()),
    );

    const flatExpectedPoints = Array.from(
      new Set(expectedPointsArrays.flat()),
    );

    const sampleAnswersArrays = similarQuestions.map((q) =>
      q.sampleAnswers
        .split('\n')
        .filter((line) => line.trim())
        .slice(0, 2),
    );

    const flatSampleAnswers = Array.from(
      new Set(sampleAnswersArrays.flat()),
    ).slice(0, 3);

    const responses = await this.prisma.response.findMany({
      where: {
        question: {
          role: question.role,
        },
      },
      include: {
        context: true,
      },
      take: 10,
    });

    const allStrengths: string[] = [];
    const allWeaknesses: string[] = [];
    const allKeywords: string[] = [];

    responses.forEach((response) => {
      if (response.context) {
        allStrengths.push(...(response.context.strengths || []));
        allWeaknesses.push(...(response.context.weaknesses || []));
        allKeywords.push(...(response.context.keywords || []));
      }
    });

    const historicalPatterns = {
      strengths: Array.from(new Set(allStrengths)).slice(0, 5),
      weaknesses: Array.from(new Set(allWeaknesses)).slice(0, 5),
      commonKeywords: Array.from(new Set(allKeywords)).slice(0, 10),
    };

    return {
      similarQuestions: similarQuestions.map((q) => ({
        id: q.id,
        content: q.content,
        expectedPoints: q.expectedPoints
          .split('\n')
          .filter((line) => line.trim()),
      })),
      sampleAnswers: flatSampleAnswers,
      historicalPatterns,
    };
  }
}
