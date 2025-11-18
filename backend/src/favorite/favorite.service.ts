import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateFavoriteDto, DeleteFavoriteDto } from '../dto/favorite.dto';
import { FavoriteRepository } from '../repositories/favorite.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Injectable()
export class FavoriteService {
  constructor(
    private favoriteRepository: FavoriteRepository,
    private coworkingRepository: CoworkingRepository,
  ) {}

  async getUserFavoritesPaginated(
    userId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;
    return this.favoriteRepository.getUserFavoritesPaginated(
      userId,
      skip,
      limit,
    );
  }

  async getAllUserFavorites(userId: string) {
    return this.favoriteRepository.getAllUserFavorites(userId);
  }

  async getUserFavoriteIds(userId: string): Promise<number[]> {
    return this.favoriteRepository.getUserFavoriteIds(userId);
  }

  async addFavorite(userId: string, dto: CreateFavoriteDto) {
    // Проверяем существует ли коворкинг
    const coworking = await this.coworkingRepository.getByIdWithAll(
      dto.coworkingId,
    );
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    // Проверяем не добавлен ли уже в избранное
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

  async removeFavorite(userId: string, dto: DeleteFavoriteDto) {
    // Проверяем существует ли коворкинг
    const coworking = await this.coworkingRepository.getByIdWithAll(
      dto.coworkingId,
    );
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    // Проверяем есть ли в избранном
    const existingFavorite =
      await this.favoriteRepository.getFavoriteByUserAndCoworking(
        userId,
        dto.coworkingId,
      );

    if (!existingFavorite) {
      throw new NotFoundException('Коворкинг не найден в избранном');
    }

    await this.favoriteRepository.deleteFavorite(userId, dto.coworkingId);

    return { message: 'Коворкинг удален из избранного' };
  }

  async removeFavoriteById(userId: string, coworkingId: number) {
    // Проверяем есть ли в избранном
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
