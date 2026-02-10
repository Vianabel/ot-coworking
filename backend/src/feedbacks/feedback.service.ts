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
import { RentalRepository } from '../repositories/rental.repository';
import { ReactionType, Role } from '@prisma/client';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class FeedbackService {
  constructor(
    private feedbackRepository: FeedbackRepository,
    private userRepository: UserRepository,
    private rentalRepository: RentalRepository,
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
            name: feedback.User?.name || 'Аноним',
            likes: feedback.likesCount,
            dislikes: feedback.dislikesCount,
            userReaction: feedback.userReaction,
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
}
