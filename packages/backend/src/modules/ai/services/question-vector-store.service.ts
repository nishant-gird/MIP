import { Injectable } from '@nestjs/common';
import { Question } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

export interface QuestionVectorSearchResult extends Question {
  similarity: number;
}

@Injectable()
export class QuestionVectorStoreService {
  constructor(private prisma: PrismaService) {}

  async searchSimilarQuestions(
    role: string,
    queryEmbedding: number[],
    limit = 3,
  ): Promise<QuestionVectorSearchResult[]> {
    const questions = await this.prisma.question.findMany({
      where: { role },
    });

    return questions
      .filter((question) => question.embedding !== null)
      .map((question) => ({
        ...question,
        similarity: this.cosineSimilarity(
          queryEmbedding,
          question.embedding as number[],
        ),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (normA * normB);
  }
}
