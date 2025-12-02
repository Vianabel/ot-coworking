import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class FavoriteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getUserFavorites(
    userId: string,
    page: number,
    limit: number,
    search: string,
  ) {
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
  }

  async getFavoriteByUserAndCoworking(userId: string, coworkingId: number) {
    return this.prisma.favorite.findUnique({
      where: {
        userId_coworkingId: {
          userId,
          coworkingId,
        },
      },
    });
  }

  async createFavorite(userId: string, coworkingId: number) {
    const favorite = await this.prisma.favorite.create({
      data: {
        userId,
        coworkingId,
      },
    });
    await this.prisma.coworking.update({
      where: { id: coworkingId },
      data: {
        userFavorite: {
          increment: 1,
        },
      },
    });
    return favorite;
  }

  async deleteFavorite(userId: string, coworkingId: number) {
    const favorite = await this.prisma.favorite.delete({
      where: {
        userId_coworkingId: {
          userId,
          coworkingId,
        },
      },
    });

    await this.prisma.coworking.update({
      where: { id: coworkingId },
      data: {
        userFavorite: {
          decrement: 1,
        },
      },
    });
    return favorite;
  }

  async getFavoriteCountByCoworking(coworkingId: number): Promise<number> {
    const result = await this.prisma.coworking.findUnique({
      where: { id: coworkingId },
      select: { userFavorite: true },
    });
    if (!result) {
      return 0;
    }
    return result.userFavorite;
  }
}
