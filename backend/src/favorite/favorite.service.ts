import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateFavoriteDto } from '../dto/favorite.dto';
import { FavoriteRepository } from './favorite.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class FavoriteService {
  constructor(
    private favoriteRepository: FavoriteRepository,
    private coworkingRepository: CoworkingRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(FavoriteService.name);
  }

  @LogExecution()
  async getUserFavorites(
    userId: string,
    page: number,
    limit: number,
    search: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'favorite',
      'get_user_favorites',
      userRole,
      async () => {
        this.logger.info('Получение избранных коворкингов пользователя', {
          userId,
          page,
          limit,
          search,
        });
        const result = await this.favoriteRepository.getUserFavorites(
          userId,
          page,
          limit,
          search,
        );
        this.logger.info(
          `Найдено ${result.data.length} избранных коворкингов`,
          {
            userId,
            total: result.total,
            totalPages: result.totalPages,
          },
        );
        return result;
      },
    );
  }

  @LogExecution()
  async addFavorite(
    userId: string,
    dto: CreateFavoriteDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'favorite',
      'add_favorite',
      userRole,
      async () => {
        this.logger.info('Добавление коворкинга в избранное', {
          userId,
          coworkingId: dto.coworkingId,
        });

        const coworking = await this.coworkingRepository.coworkingExists(
          dto.coworkingId,
        );
        if (!coworking) {
          this.logger.warn(`Коворкинг с ID ${dto.coworkingId} не найден`);
          throw new NotFoundException('Коворкинг не найден');
        }

        const existingFavorite =
          await this.favoriteRepository.getFavoriteByUserAndCoworking(
            userId,
            dto.coworkingId,
          );

        if (existingFavorite) {
          this.logger.warn(
            `Коворкинг ${dto.coworkingId} уже в избранном у пользователя ${userId}`,
          );
          throw new ConflictException('Коворкинг уже в избранном');
        }

        const result = await this.favoriteRepository.createFavorite(
          userId,
          dto.coworkingId,
        );

        this.logger.info(
          `Коворкинг ${dto.coworkingId} добавлен в избранное пользователя ${userId}`,
        );
        return result;
      },
    );
  }

  @LogExecution()
  async removeFavoriteById(
    userId: string,
    coworkingId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<{ message: string }>(
      'favorite',
      'remove_favorite',
      userRole,
      async () => {
        this.logger.info('Удаление коворкинга из избранного', {
          userId,
          coworkingId,
        });
        const existingFavorite =
          await this.favoriteRepository.getFavoriteByUserAndCoworking(
            userId,
            coworkingId,
          );

        if (!existingFavorite) {
          this.logger.warn(
            `Коворкинг ${coworkingId} не найден в избранном пользователя ${userId}`,
          );
          throw new NotFoundException('Коворкинг не найден в избранном');
        }

        await this.favoriteRepository.deleteFavorite(userId, coworkingId);

        this.logger.info(
          `Коворкинг ${coworkingId} удален из избранного пользователя ${userId}`,
        );
        return { message: 'Коворкинг удален из избранного' };
      },
    );
  }

  @LogExecution()
  async getFavoriteCount(
    coworkingId: number,
    userRole: string = 'anonymous',
  ): Promise<number> {
    return this.metricsService.trackOperation<number>(
      'favorite',
      'get_favorite_count',
      userRole,
      async () => {
        this.logger.info(
          `Получение количества избранных для коворкинга ${coworkingId}`,
        );
        const count =
          await this.favoriteRepository.getFavoriteCountByCoworking(
            coworkingId,
          );
        this.logger.debug(
          `Коворкинг ${coworkingId} имеет ${count} добавлений в избранное`,
        );
        return count;
      },
    );
  }

  @LogExecution()
  async checkIsFavorite(
    userId: string,
    coworkingId: number,
    userRole: string = 'anonymous',
  ): Promise<boolean> {
    return this.metricsService.trackOperation<boolean>(
      'favorite',
      'check_is_favorite',
      userRole,
      async () => {
        this.logger.info('Проверка коворкинга в избранном пользователя', {
          userId,
          coworkingId,
        });
        const favorite =
          await this.favoriteRepository.getFavoriteByUserAndCoworking(
            userId,
            coworkingId,
          );
        const isFavorite = !!favorite;
        this.logger.debug(
          `Коворкинг ${coworkingId} в избранном пользователя ${userId}: ${isFavorite}`,
        );
        return isFavorite;
      },
    );
  }
}
