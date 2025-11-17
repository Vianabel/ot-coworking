import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class FavoriteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getUserFavorites(userId: string) {
    return this.prisma.favorite.findMany({
      where: { userId },
      include: {
        Coworking: {
          include: {
            Pictures: true,
            Location: true,
            Category: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getFavoriteById(id: number) {
    return this.prisma.favorite.findUnique({
      where: { id },
      include: {
        Coworking: true,
      },
    });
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
    return this.prisma.favorite.create({
      data: {
        userId,
        coworkingId,
      },
      include: {
        Coworking: {
          include: {
            Pictures: true,
            Location: true,
            Category: true,
          },
        },
      },
    });
  }

  async deleteFavorite(userId: string, coworkingId: number) {
    return this.prisma.favorite.delete({
      where: {
        userId_coworkingId: {
          userId,
          coworkingId,
        },
      },
    });
  }

  async getUserFavoriteIds(userId: string): Promise<number[]> {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      select: { coworkingId: true },
    });

    return favorites.map((fav) => fav.coworkingId);
  }

  async getFavoriteCountByCoworking(coworkingId: number): Promise<number> {
    return this.prisma.favorite.count({
      where: { coworkingId },
    });
  }
}
