import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateFavoriteDto } from '../dto/favorite.dto';
import { FavoriteRepository } from '../repositories/favorite.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Injectable()
export class FavoriteService {
  constructor(
    private favoriteRepository: FavoriteRepository,
    private coworkingRepository: CoworkingRepository,
  ) {}

  async getUserFavorites(
    userId: string,
    page: number,
    limit: number,
    search: string,
  ) {
    const result = await this.favoriteRepository.getUserFavorites(
      userId,
      page,
      limit,
      search,
    );
    return result;
  }

  async addFavorite(userId: string, dto: CreateFavoriteDto) {
    const coworking = await this.coworkingRepository.getCoworkingByIdWithPicture(
      dto.coworkingId,
    );
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const existingFavorite =
      await this.favoriteRepository.getFavoriteByUserAndCoworking(
        userId,
        dto.coworkingId,
      );

    if (existingFavorite) {
      throw new ConflictException('Коворкинг уже в избранном');
    }

    return this.favoriteRepository.createFavorite(userId, dto.coworkingId);
  }

  async removeFavoriteById(userId: string, coworkingId: number) {
    const existingFavorite =
      await this.favoriteRepository.getFavoriteByUserAndCoworking(
        userId,
        coworkingId,
      );

    if (!existingFavorite) {
      throw new NotFoundException('Коворкинг не найден в избранном');
    }

    await this.favoriteRepository.deleteFavorite(userId, coworkingId);

    return { message: 'Коворкинг удален из избранного' };
  }

  async getFavoriteCount(coworkingId: number): Promise<number> {
    return this.favoriteRepository.getFavoriteCountByCoworking(coworkingId);
  }

  async checkIsFavorite(userId: string, coworkingId: number): Promise<boolean> {
    const favorite =
      await this.favoriteRepository.getFavoriteByUserAndCoworking(
        userId,
        coworkingId,
      );
    return !!favorite;
  }
}
