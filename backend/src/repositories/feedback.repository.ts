import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class FeedbackRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getByUserAndCoworking(roleId: string, coworkingId: number) {
    return this.prisma.feedback.findFirst({
      where: {
        coworkingId: coworkingId,
        userId: roleId,
      },
    });
  }

  async getFeedbackById(feedbackId: number) {
    return this.prisma.feedback.findUnique({
      where: { id: feedbackId },
    });
  }

  async getFeedbacksWithPagination(
    coworkingId: number,
    skip: number,
    take: number,
    search?: string,
    userName?: string,
  ) {
    const where: any = { coworkingId };

    if (search && search.trim() !== '') {
      where.feedbackText = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (userName && userName.trim() !== '') {
      where.User = {
        name: {
          contains: userName,
          mode: 'insensitive',
        },
      };
    }

    const [feedbacks, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where,
        orderBy: { dateOfFeedback: 'desc' },
        skip,
        take,
        include: {
          User: {
            select: { name: true },
          },
        },
      }),
      this.prisma.feedback.count({ where }),
    ]);

    return { feedbacks, total };
  }

  async createFeedback(
    userId: string,
    coworkingId: number,
    feedbackText: string,
    rating: number,
  ) {
    const feedback = await this.prisma.feedback.create({
      data: {
        userId: userId,
        coworkingId: coworkingId,
        feedbackText: feedbackText,
        rating: rating,
      },
    });

    await this.updateCoworkingRating(coworkingId);
    return feedback;
  }

  async updateFeedback(
    feedbackId: number,
    feedbackText: string,
    rating: number,
  ) {
    const feedback = await this.prisma.feedback.update({
      where: { id: feedbackId },
      data: {
        feedbackText: feedbackText,
        rating: rating,
      },
    });

    const coworkingIdFromFeedback = await this.prisma.feedback.findUnique({
      where: { id: feedbackId },
      select: { coworkingId: true },
    });

    if (coworkingIdFromFeedback?.coworkingId != null) {
      await this.updateCoworkingRating(coworkingIdFromFeedback.coworkingId);
    }

    return feedback;
  }

  async deleteFeedback(feedbackId: number) {
    const feedback = await this.prisma.feedback.delete({
      where: { id: feedbackId },
    });

    const coworkingIdFromFeedback = await this.prisma.feedback.findUnique({
      where: { id: feedbackId },
      select: { coworkingId: true },
    });

    if (coworkingIdFromFeedback?.coworkingId != null) {
      await this.updateCoworkingRating(coworkingIdFromFeedback.coworkingId);
    }
    return feedback;
  }

  private async updateCoworkingRating(coworkingId: number) {
    const aggregate = await this.prisma.feedback.aggregate({
      where: { coworkingId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.coworking.update({
      where: { id: coworkingId },
      data: {
        avgRating: aggregate._avg.rating || 0,
        ratingCount: aggregate._count.rating || 0,
      },
    });
  }
}
