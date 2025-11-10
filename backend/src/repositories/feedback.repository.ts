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

  async getWithPagination(coworkingId: number, skip: number, take: number) {
    const [feedbacks, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where: { coworkingId },
        orderBy: { dateOfFeedback: 'desc' },
        skip,
        take,
        include: {
          User: {
            select: { email: true },
          },
        },
      }),
      this.prisma.feedback.count({ where: { coworkingId } }),
    ]);

    return { feedbacks, total };
  }

  async create(
    roleId: string,
    coworkingId: number,
    feedbackText: string,
    rating: number,
  ) {
    return this.prisma.feedback.create({
      data: {
        userId: roleId,
        coworkingId: coworkingId,
        feedbackText: feedbackText,
        rating: rating,
      },
    });
  }

  async update(feedbackId: number, feedbackText: string, rating: number) {
    return this.prisma.feedback.update({
      where: { id: feedbackId },
      data: {
        feedbackText: feedbackText,
        rating: rating,
      },
    });
  }

  async deleteFeedback(feedbackId: number) {
    return this.prisma.feedback.delete({
      where: { id: feedbackId },
    });
  }
}
