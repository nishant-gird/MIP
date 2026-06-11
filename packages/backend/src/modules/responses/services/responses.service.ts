import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { SubmitResponseDto } from '../dtos/response.dto';
import { ContextExtractionService } from '../../ai/services/context-extraction.service';

@Injectable()
export class ResponsesService {
  constructor(
    private prisma: PrismaService,
    private contextExtractionService: ContextExtractionService,
  ) {}

  async submitResponse(userId: string, dto: SubmitResponseDto) {
    // Verify interview exists and belongs to user
    const interview = await this.prisma.interview.findUnique({
      where: { id: dto.interviewId },
    });

    if (!interview || interview.userId !== userId) {
      throw new NotFoundException('Interview not found');
    }

    const response = await this.prisma.response.create({
      data: {
        interviewId: dto.interviewId,
        questionId: dto.questionId,
        answerText: dto.answerText,
        aiScore: dto.aiScore,
        aiFeedback: dto.aiFeedback || '',
        strengths: dto.strengths || [],
        improvements: dto.improvements || [],
      },
    });

    if (this.shouldStoreForLearning(dto)) {
      const feedback = this.buildLearningFeedback(dto);
      await this.contextExtractionService.extractAndSaveContext(
        response.id,
        feedback,
        dto.answerText,
      );
    }

    return response;
  }

  async getInterviewResponses(interviewId: string, userId: string) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
    });

    if (!interview || interview.userId !== userId) {
      throw new NotFoundException('Interview not found');
    }

    return this.prisma.response.findMany({
      where: { interviewId },
      include: { question: true },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async getResponse(id: string) {
    return this.prisma.response.findUnique({
      where: { id },
      include: { question: true, interview: true, context: true },
    });
  }

  private shouldStoreForLearning(dto: SubmitResponseDto): boolean {
    const hasAnswer = dto.answerText.trim().length >= 40;
    const hasFeedback =
      Boolean(dto.aiFeedback?.trim()) ||
      Boolean(dto.strengths?.length) ||
      Boolean(dto.improvements?.length);
    const passesScoreGate = dto.aiScore === undefined || dto.aiScore >= 60;

    return hasAnswer && hasFeedback && passesScoreGate;
  }

  private buildLearningFeedback(dto: SubmitResponseDto): string {
    return [
      dto.aiFeedback,
      dto.strengths?.length ? `Strengths: ${dto.strengths.join(', ')}` : '',
      dto.improvements?.length
        ? `Improvements: ${dto.improvements.join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
}
