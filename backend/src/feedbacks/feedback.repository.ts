import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';
import { Prisma, ReactionType } from '@prisma/client';

@Injectable()
export class FeedbackRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FeedbackRepository.name);
  }

  async getByUserAndCoworking(roleId: string, coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'feedback',
      'find_by_user_coworking',
      'feedback',
      async () => {
        return this.prisma.feedback.findFirst({
          where: {
            coworkingId: coworkingId,
            userId: roleId,
          },
        });
      },
    );
  }

  async getFeedbackById(feedbackId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'feedback',
      'find_by_id',
      'feedback',
      async () => {
        return this.prisma.feedback.findUnique({
          where: { id: feedbackId },
        });
      },
    );
  }

  async toggleReaction(
    feedbackId: number,
    userId: string,
    reactionType: ReactionType,
  ) {
    const existingReaction = await this.prisma.feedbackReaction.findUnique({
      where: {
        feedbackId_userId: {
          feedbackId,
          userId,
        },
      },
    });

    return this.prisma.$transaction(async (tx) => {
      if (existingReaction) {
        if (existingReaction.type === reactionType) {
          await tx.feedbackReaction.delete({
            where: {
              feedbackId_userId: {
                feedbackId,
                userId,
              },
            },
          });

          await this.updateCounter(tx, feedbackId, reactionType, 'decrement');
          return { action: 'removed', type: reactionType };
        } else {
          await tx.feedbackReaction.update({
            where: {
              feedbackId_userId: {
                feedbackId,
                userId,
              },
            },
            data: { type: reactionType },
          });

          await this.updateCounter(tx, feedbackId, reactionType, 'increment');
          await this.updateCounter(
            tx,
            feedbackId,
            existingReaction.type,
            'decrement',
          );
          return {
            action: 'changed',
            from: existingReaction.type,
            to: reactionType,
          };
        }
      } else {
        await tx.feedbackReaction.create({
          data: {
            feedbackId,
            userId,
            type: reactionType,
          },
        });

        await this.updateCounter(tx, feedbackId, reactionType, 'increment');
        return { action: 'added', type: reactionType };
      }
    });
  }

  private async updateCounter(
    tx: Prisma.TransactionClient,
    feedbackId: number,
    reactionType: ReactionType,
    operation: 'increment' | 'decrement',
  ) {
    const field =
      reactionType === ReactionType.LIKE ? 'likesCount' : 'dislikesCount';

    await tx.feedback.update({
      where: { id: feedbackId },
      data: {
        [field]: { [operation]: 1 },
      },
    });
  }

  async getFeedbacksWithPagination(
    coworkingId: number,
    skip: number,
    take: number,
    search?: string,
    userName?: string,
    currentUserId?: string,
  ) {
    return this.metricsService.trackDatabaseQuery<{
      feedbacks: any[];
      total: number;
    }>('feedback', 'find_many_paginated', 'feedback', async () => {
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

      const include: any = {
        User: {
          select: { name: true },
        },
      };

      if (currentUserId) {
        include.FeedbackReactions = {
          where: {
            userId: currentUserId,
          },
          select: {
            type: true,
          },
        };
      }

      const [feedbacks, total] = await Promise.all([
        this.prisma.feedback.findMany({
          where,
          orderBy: { dateOfFeedback: 'desc' },
          skip,
          take,
          include,
        }),
        this.prisma.feedback.count({ where }),
      ]);

      const feedbacksWithReactions = feedbacks as any[];

      const formattedFeedbacks = feedbacksWithReactions.map((feedback: any) => {
        let userReaction: 'LIKE' | 'DISLIKE' | null = null;

        if (
          feedback.FeedbackReactions &&
          Array.isArray(feedback.FeedbackReactions)
        ) {
          const reaction = feedback.FeedbackReactions[0];
          if (reaction && typeof reaction === 'object' && 'type' in reaction) {
            const type = reaction.type as string;
            if (type === 'LIKE' || type === 'DISLIKE') {
              userReaction = type;
            }
          }
        }

        const { FeedbackReactions, ...restFeedback } = feedback;

        return {
          ...restFeedback,
          userReaction,
        };
      });

      return { feedbacks: formattedFeedbacks, total };
    });
  }

  async createFeedback(
    userId: string,
    coworkingId: number,
    feedbackText: string,
    rating: number,
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'feedback',
      'create',
      'feedback',
      async () => {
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
      },
    );
  }

  async updateFeedback(
    feedbackId: number,
    feedbackText: string,
    rating: number,
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'feedback',
      'update',
      'feedback',
      async () => {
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
      },
    );
  }

  async deleteFeedback(feedbackId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'feedback',
      'delete',
      'feedback',
      async () => {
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
      },
    );
  }

  private async updateCoworkingRating(coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'feedback',
      'update_coworking_rating',
      'coworking',
      async () => {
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
      },
    );
  }
}
