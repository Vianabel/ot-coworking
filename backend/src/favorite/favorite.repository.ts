import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Prisma } from '@prisma/client';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class FavoriteRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FavoriteRepository.name);
  }

  async getUserFavorites(
    userId: string,
    page: number,
    limit: number,
    search: string,
  ) {
    return this.metricsService.trackDatabaseQuery<{
      data: any[];
      total: number;
      totalPages: number;
    }>('favorite', 'find_many_paginated', 'favorite', async () => {
      const pageNum = Number(page);
      const limitNum = Number(limit);

      const skip = (pageNum - 1) * limitNum;

      const whereClause: Prisma.FavoriteWhereInput = {
        userId,
        ...(search && {
          Coworking: {
            name: {
              contains: search,
              mode: Prisma.QueryMode.insensitive,
            },
          },
        }),
      };

      const [data, total] = await Promise.all([
        this.prisma.favorite.findMany({
          where: whereClause,
          include: {
            Coworking: {
              include: {
                Pictures: {
                  take: 1,
                },
                Location: true,
                Category: true,
              },
            },
          },
          skip,
          take: limitNum,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.favorite.count({
          where: whereClause,
        }),
      ]);

      return {
        data: data.map((fav) => fav.Coworking).filter(Boolean),
        total,
        totalPages: Math.ceil(total / limitNum),
      };
    });
  }

  async getFavoriteByUserAndCoworking(userId: string, coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'favorite',
      'find_unique_user_coworking',
      'favorite',
      async () => {
        return this.prisma.favorite.findUnique({
          where: {
            userId_coworkingId: {
              userId,
              coworkingId,
            },
          },
        });
      },
    );
  }

  async createFavorite(userId: string, coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'favorite',
      'create',
      'favorite',
      async () => {
        const favorite = await this.prisma.favorite.create({
          data: {
            userId,
            coworkingId,
          },
        });

        await this.metricsService.trackDatabaseQuery<any>(
          'favorite',
          'update_coworking_favorite_count',
          'coworking',
          async () => {
            await this.prisma.coworking.update({
              where: { id: coworkingId },
              data: {
                userFavorite: {
                  increment: 1,
                },
              },
            });
            return null;
          },
        );

        return favorite;
      },
    );
  }

  async deleteFavorite(userId: string, coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'favorite',
      'delete',
      'favorite',
      async () => {
        const favorite = await this.prisma.favorite.delete({
          where: {
            userId_coworkingId: {
              userId,
              coworkingId,
            },
          },
        });

        await this.metricsService.trackDatabaseQuery<any>(
          'favorite',
          'update_coworking_favorite_count',
          'coworking',
          async () => {
            await this.prisma.coworking.update({
              where: { id: coworkingId },
              data: {
                userFavorite: {
                  decrement: 1,
                },
              },
            });
            return null;
          },
        );

        return favorite;
      },
    );
  }

  async getFavoriteCountByCoworking(coworkingId: number): Promise<number> {
    return this.metricsService.trackDatabaseQuery<number>(
      'favorite',
      'get_favorite_count',
      'coworking',
      async () => {
        const result = await this.prisma.coworking.findUnique({
          where: { id: coworkingId },
          select: { userFavorite: true },
        });
        if (!result) {
          return 0;
        }
        return result.userFavorite;
      },
    );
  }
}
