import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FeedbackDto } from '../dto/feedback.dto';
import { FeedbackRepository } from './feedback.repository';
import { UserRepository } from '../repositories/user.repository';
import { RentalRepository } from '../payments/repositories/rental.repository';
import { MediaType, ReactionType, Role } from '@prisma/client';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';
import { FeedbackMediaService } from './feedback-media.service';
import { CreateFeedbackMediaDto } from '../dto/feedback-media.dto';
import {
  CreateFeedbackWithMediaDto,
  UpdateFeedbackWithMediaDto,
} from '../dto/feedback-with-media.dto';
import { ProcessedPhoto, ProcessedVideo } from './feedback-media.service';

@Injectable()
export class FeedbackService {
  constructor(
    private feedbackRepository: FeedbackRepository,
    private userRepository: UserRepository,
    private rentalRepository: RentalRepository,
    private feedbackMediaService: FeedbackMediaService,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(FeedbackService.name);
  }

  @LogExecution()
  async getFeedbacksByCoworking(
    coworkingId: number,
    page: number = 1,
    limit: number = 10,
    search?: string,
    userName?: string,
    userRole: string = 'anonymous',
    currentUserId?: string,
  ) {
    return this.metricsService.trackOperation<any>(
      'feedback',
      'get_by_coworking',
      userRole,
      async () => {
        this.logger.info('Получение отзывов по коворкингу', {
          coworkingId,
          page,
          limit,
          search,
          userName,
          currentUserId,
        });

        if (isNaN(page) || page < 1) page = 1;
        if (isNaN(limit) || limit < 1) limit = 10;

        const skip = (page - 1) * limit;
        const { feedbacks, total } =
          await this.feedbackRepository.getFeedbacksWithPagination(
            coworkingId,
            skip,
            limit,
            search,
            userName,
            currentUserId,
          );

        this.logger.info('Отзывы по коворкингу получены', {
          coworkingId,
          total,
          page,
          totalPages: Math.ceil(total / limit),
          count: feedbacks.length,
        });

        return {
          data: feedbacks.map((feedback) => ({
            id: feedback.id,
            feedbackText: feedback.feedbackText,
            rating: feedback.rating,
            dateOfFeedback: feedback.dateOfFeedback,
            userId: feedback.userId,
            name: feedback.name,
            likes: feedback.likesCount,
            dislikes: feedback.dislikesCount,
            userReaction: feedback.userReaction,
            media: feedback.media || [],
          })),
          total,
          page,
          totalPages: Math.ceil(total / limit),
        };
      },
    );
  }

  @LogExecution()
  async createFeedback(
    userId: string,
    dto: FeedbackDto,
    coworkingId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'feedback',
      'create',
      userRole,
      async () => {
        this.logger.info('Создание отзыва', {
          userId,
          coworkingId,
          rating: dto.rating,
        });
        const user = await this.userRepository.getUserById(userId);

        if (!user) {
          this.logger.warn(`Пользователь с ID ${userId} не найден`);
          throw new NotFoundException('Пользователь не найден');
        }

        const rentalRecord =
          await this.rentalRepository.getCompletedByUserAndCoworking(
            userId,
            coworkingId,
          );

        if (!rentalRecord) {
          this.logger.warn(
            `Запись об аренде не найдена для пользователя ${userId} и коворкинга ${coworkingId}`,
          );
          throw new NotFoundException('Запись об аренде не найдена');
        }

        const rentalDate = new Date(rentalRecord.date_of_rent);
        const today = new Date();

        const rentalDateOnly = new Date(
          rentalDate.getFullYear(),
          rentalDate.getMonth(),
          rentalDate.getDate(),
        );
        const todayOnly = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate(),
        );

        if (rentalDateOnly >= todayOnly) {
          this.logger.warn(
            `Пользователь ${userId} пытается оставить отзыв в день аренды коворкинга ${coworkingId}`,
          );
          throw new BadRequestException(
            'Вы можете оставить отзыв на следующий день после аренды',
          );
        }

        if (!rentalRecord) {
          this.logger.warn(
            `Пользователь ${userId} не арендовал коворкинг ${coworkingId}`,
          );
          throw new ForbiddenException(
            'Вы можете оставить отзыв только если вы арендовали данный коворкинг',
          );
        }

        const existingFeedback =
          await this.feedbackRepository.getByUserAndCoworking(
            userId,
            coworkingId,
          );

        if (existingFeedback) {
          this.logger.warn(
            `Пользователь ${userId} уже оставлял отзыв для коворкинга ${coworkingId}`,
          );
          throw new ConflictException(
            'Вы можете оставить только 1 отзыв на коворкинг',
          );
        }

        const result = await this.feedbackRepository.createFeedback(
          userId,
          coworkingId,
          dto.feedbackText,
          dto.rating,
        );
        this.logger.info(`Отзыв успешно создан с ID: ${result.id}`, {
          feedbackId: result.id,
          userId,
          coworkingId,
        });

        return result;
      },
    );
  }

  @LogExecution()
  async updateFeedback(
    feedbackId: number,
    userId: string,
    userRole: string,
    dto: FeedbackDto,
    metricsUserRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'feedback',
      'update',
      metricsUserRole,
      async () => {
        this.logger.info('Обновление отзыва', {
          feedbackId,
          userId,
          userRole,
          rating: dto.rating,
        });
        const user = await this.userRepository.getUserById(userId);

        if (!user) {
          this.logger.warn(`Пользователь с ID ${userId} не найден`);
          throw new NotFoundException('Пользователь не найден');
        }

        const feedback =
          await this.feedbackRepository.getFeedbackById(feedbackId);

        if (!feedback) {
          this.logger.warn(`Отзыв с ID ${feedbackId} не найден`);
          throw new NotFoundException('Отзыв не найден');
        }

        if (feedback.userId !== userId && userRole !== Role.administrator) {
          this.logger.warn(
            `Пользователь ${userId} пытается обновить чужой отзыв ${feedbackId}`,
          );
          throw new ForbiddenException('Вы можете изменять только свои отзывы');
        }

        this.logger.info(`Отзыв ${feedbackId} успешно обновлен`, {
          feedbackId,
          userId,
        });

        return await this.feedbackRepository.updateFeedback(
          feedbackId,
          dto.feedbackText,
          dto.rating,
        );
      },
    );
  }

  @LogExecution()
  async deleteFeedback(
    feedbackId: number,
    userId: string,
    userRole: string,
    metricsUserRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<{ message: string }>(
      'feedback',
      'delete',
      metricsUserRole,
      async () => {
        this.logger.info('Удаление отзыва', {
          feedbackId,
          userId,
          userRole,
        });
        const feedback =
          await this.feedbackRepository.getFeedbackById(feedbackId);

        if (!feedback) {
          this.logger.warn(`Отзыв с ID ${feedbackId} не найден`);
          throw new NotFoundException('Отзыв не найден');
        }

        if (feedback.userId !== userId && userRole !== Role.administrator) {
          this.logger.warn(
            `Пользователь ${userId} пытается удалить чужой отзыв ${feedbackId}`,
          );
          throw new ForbiddenException('Вы можете удалять только свои отзывы');
        }

        await this.feedbackRepository.deleteFeedback(feedbackId);

        this.logger.info(`Отзыв ${feedbackId} успешно удален`, {
          feedbackId,
          userId,
        });
        return { message: 'Отзыв удалён' };
      },
    );
  }

  async toggleReaction(
    feedbackId: number,
    userId: string,
    reactionType: ReactionType,
  ) {
    const feedback = await this.feedbackRepository.getFeedbackById(feedbackId);

    if (!feedback) {
      this.logger.warn(`Отзыв с ID ${feedbackId} не найден`);
      throw new NotFoundException('Отзыв не найден');
    }

    return this.feedbackRepository.toggleReaction(
      feedbackId,
      userId,
      reactionType,
    );
  }

  @LogExecution()
  async createFeedbackWithMedia(
    userId: string,
    dto: CreateFeedbackWithMediaDto,
    coworkingId: number,
    files: { photos?: Express.Multer.File[]; video?: Express.Multer.File[] },
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'feedback',
      'create_with_media',
      userRole,
      async () => {
        this.logger.info('Создание отзыва с медиа', {
          userId,
          coworkingId,
          dto,
          photoCount: files.photos?.length || 0,
          hasVideo: !!files.video,
        });

        // Преобразуем рейтинг
        const rating = parseInt(dto.rating, 10);
        if (isNaN(rating) || rating < 1 || rating > 5) {
          throw new BadRequestException('Рейтинг должен быть числом от 1 до 5');
        }

        const user = await this.userRepository.getUserById(userId);

        if (!user) {
          this.logger.warn(`Пользователь с ID ${userId} не найден`);
          throw new NotFoundException('Пользователь не найден');
        }

        const rentalRecord =
          await this.rentalRepository.getCompletedByUserAndCoworking(
            userId,
            coworkingId,
          );

        if (!rentalRecord) {
          this.logger.warn(
            `Запись об аренде не найдена для пользователя ${userId} и коворкинга ${coworkingId}`,
          );
          throw new NotFoundException('Запись об аренде не найдена');
        }

        const rentalDate = new Date(rentalRecord.date_of_rent);
        const today = new Date();

        const rentalDateOnly = new Date(
          rentalDate.getFullYear(),
          rentalDate.getMonth(),
          rentalDate.getDate(),
        );
        const todayOnly = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate(),
        );

        if (rentalDateOnly >= todayOnly) {
          this.logger.warn(
            `Пользователь ${userId} пытается оставить отзыв в день аренды коворкинга ${coworkingId}`,
          );
          throw new BadRequestException(
            'Вы можете оставить отзыв на следующий день после аренды',
          );
        }

        if (!rentalRecord) {
          this.logger.warn(
            `Пользователь ${userId} не арендовал коворкинг ${coworkingId}`,
          );
          throw new ForbiddenException(
            'Вы можете оставить отзыв только если вы арендовали данный коворкинг',
          );
        }

        const existingFeedback =
          await this.feedbackRepository.getByUserAndCoworking(
            userId,
            coworkingId,
          );

        if (existingFeedback) {
          this.logger.warn(
            `Пользователь ${userId} уже оставлял отзыв для коворкинга ${coworkingId}`,
          );
          throw new ConflictException(
            'Вы можете оставить только 1 отзыв на коворкинг',
          );
        }

        const media: CreateFeedbackMediaDto[] = [];

        // Обработка фото
        if (files.photos && files.photos.length > 0) {
          const processedPhotos = await this.feedbackMediaService.processPhotos(
            files.photos,
          );
          media.push(
            ...processedPhotos.map((photo) => ({
              mediaType: photo.mediaType,
              mediaUrl: photo.mediaUrl,
              thumbnailUrl: photo.thumbnailUrl ?? undefined, // Преобразуем null в undefined
            })),
          );
        }

        // Обработка видео
        if (files.video && files.video.length > 0) {
          const processedVideo = await this.feedbackMediaService.processVideo(
            files.video[0],
          );
          if (processedVideo) {
            media.push({
              mediaType: processedVideo.mediaType,
              mediaUrl: processedVideo.mediaUrl,
              thumbnailUrl: processedVideo.thumbnailUrl ?? undefined, // Преобразуем null в undefined
            });
          }
        }

        // Создание отзыва с медиа
        const result = await this.feedbackRepository.createFeedbackWithMedia(
          userId,
          coworkingId,
          dto.feedbackText,
          rating,
          media,
        );

        this.logger.info(`Отзыв с медиа успешно создан с ID: ${result.id}`, {
          feedbackId: result.id,
          userId,
          coworkingId,
          mediaCount: media.length,
        });

        return result;
      },
    );
  }

  @LogExecution()
  async updateFeedbackWithMedia(
    feedbackId: number,
    userId: string,
    userRole: string,
    dto: UpdateFeedbackWithMediaDto,
    files: { photos?: Express.Multer.File[]; video?: Express.Multer.File[] },
    metricsUserRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'feedback',
      'update_with_media',
      metricsUserRole,
      async () => {
        this.logger.info('Обновление отзыва с медиа', {
          feedbackId,
          userId,
          userRole,
          dto,
          photoCount: files.photos?.length || 0,
          hasVideo: !!files.video,
        });

        // Проверка пользователя
        const user = await this.userRepository.getUserById(userId);
        if (!user) {
          throw new NotFoundException('Пользователь не найден');
        }

        // Проверка отзыва и прав
        const existingFeedback =
          await this.feedbackRepository.getFeedbackWithMediaById(feedbackId);
        if (!existingFeedback) {
          throw new NotFoundException('Отзыв не найден');
        }

        if (
          existingFeedback.userId !== userId &&
          userRole !== Role.administrator
        ) {
          throw new ForbiddenException('Вы можете изменять только свои отзывы');
        }

        // Преобразуем рейтинг если он передан
        let rating: number | undefined;
        if (dto.rating) {
          const parsedRating = parseInt(dto.rating, 10);
          if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
            throw new BadRequestException(
              'Рейтинг должен быть числом от 1 до 5',
            );
          }
          rating = parsedRating;
        }

        // Проверка лимита медиа
        const currentMediaCount = existingFeedback.media?.length || 0;
        const newPhotosCount = files.photos?.length || 0;
        const newVideoCount = files.video ? 1 : 0;
        const deletedCount = dto.deletedMediaIds
          ? JSON.parse(dto.deletedMediaIds).length
          : 0;

        const totalAfterUpdate =
          currentMediaCount - deletedCount + newPhotosCount + newVideoCount;

        if (totalAfterUpdate > 6) {
          // 5 фото + 1 видео
          throw new BadRequestException(
            'Максимум 5 фото и 1 видео можно прикрепить к отзыву',
          );
        }

        // Обработка удаленных медиа
        const deletedMediaIds: number[] = dto.deletedMediaIds
          ? JSON.parse(dto.deletedMediaIds)
          : [];
        for (const mediaId of deletedMediaIds) {
          const mediaToDelete = existingFeedback.media?.find(
            (m) => m.id === mediaId,
          );
          if (mediaToDelete) {
            await this.feedbackMediaService.deleteMedia(mediaToDelete.mediaUrl);
            if (mediaToDelete.thumbnailUrl) {
              await this.feedbackMediaService.deleteMedia(
                mediaToDelete.thumbnailUrl,
              );
            }
          }
        }

        // Обработка новых медиа
        const newMedia: CreateFeedbackMediaDto[] = [];

        // Обработка новых фото
        if (files.photos && files.photos.length > 0) {
          const processedPhotos = await this.feedbackMediaService.processPhotos(
            files.photos,
          );
          newMedia.push(
            ...processedPhotos.map((photo) => ({
              mediaType: photo.mediaType,
              mediaUrl: photo.mediaUrl,
              thumbnailUrl: photo.thumbnailUrl ?? undefined, // Преобразуем null в undefined
            })),
          );
        }

        // Обработка нового видео
        if (files.video && files.video.length > 0) {
          // Удаляем старое видео если есть
          const oldVideo = existingFeedback.media?.find(
            (m) => m.mediaType === MediaType.VIDEO,
          );
          if (oldVideo) {
            await this.feedbackMediaService.deleteMedia(oldVideo.mediaUrl);
            if (oldVideo.thumbnailUrl) {
              await this.feedbackMediaService.deleteMedia(
                oldVideo.thumbnailUrl,
              );
            }
            deletedMediaIds.push(oldVideo.id);
          }

          const processedVideo = await this.feedbackMediaService.processVideo(
            files.video[0],
          );
          if (processedVideo) {
            newMedia.push({
              mediaType: processedVideo.mediaType,
              mediaUrl: processedVideo.mediaUrl,
              thumbnailUrl: processedVideo.thumbnailUrl ?? undefined, // Преобразуем null в undefined
            });
          }
        }

        // Обновление отзыва с медиа
        const result = await this.feedbackRepository.updateFeedbackWithMedia(
          feedbackId,
          dto.feedbackText || existingFeedback.feedbackText,
          rating || existingFeedback.rating,
          newMedia,
          deletedMediaIds,
        );

        this.logger.info(`Отзыв с медиа успешно обновлен ID: ${feedbackId}`, {
          feedbackId,
          userId,
          mediaAdded: newMedia.length,
          mediaDeleted: deletedMediaIds.length,
        });

        return result;
      },
    );
  }

  private convertProcessedPhotoToDto(
    photo: ProcessedPhoto,
  ): CreateFeedbackMediaDto {
    return {
      mediaType: photo.mediaType,
      mediaUrl: photo.mediaUrl,
      thumbnailUrl: photo.thumbnailUrl || undefined,
    };
  }

  private convertProcessedVideoToDto(
    video: ProcessedVideo,
  ): CreateFeedbackMediaDto {
    return {
      mediaType: video.mediaType,
      mediaUrl: video.mediaUrl,
      thumbnailUrl: video.thumbnailUrl || undefined,
    };
  }

  async canLeaveFeedback(
    coworkingId: number,
    userId: string,
  ): Promise<boolean> {
    try {
      const feedback =
        await this.feedbackRepository.findFeedbackByUserIdAndCoworkingId(
          coworkingId,
          userId,
        );

      return !feedback;
    } catch (error) {
      this.logger.error('Ошибка при проверке возможности оставить отзыв:', {
        error,
        coworkingId,
        userId,
      });
      throw new BadRequestException(
        'Не удалось проверить возможность оставить отзыв',
      );
    }
  }
}
