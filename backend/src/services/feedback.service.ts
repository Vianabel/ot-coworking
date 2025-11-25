import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FeedbackDto } from '../dto/feedback.dto';
import { FeedbackRepository } from '../repositories/feedback.repository';
import { UserRepository } from '../repositories/user.repository';
import { RentalRepository } from '../repositories/rental.repository';
import { Role } from '@prisma/client';

@Injectable()
export class FeedbackService {
  constructor(
    private feedbackRepository: FeedbackRepository,
    private userRepository: UserRepository,
    private rentalRepository: RentalRepository,
  ) {}

  async getFeedbacksByCoworking(
    coworkingId: number,
    page: number = 1,
    limit: number = 10,
    search?: string,
    userName?: string,
  ) {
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
      );

    return {
      data: feedbacks.map((feedback) => ({
        id: feedback.id,
        feedbackText: feedback.feedbackText,
        rating: feedback.rating,
        dateOfFeedback: feedback.dateOfFeedback,
        userId: feedback.userId,
        name: feedback.User?.name || 'Аноним',
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createFeedback(userId: string, dto: FeedbackDto, coworkingId: number) {
    const user = await this.userRepository.getUserById(userId);

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    const rentalRecord =
      await this.rentalRepository.getCompletedByUserAndCoworking(
        userId,
        coworkingId,
      );

    if (!rentalRecord) {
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
      throw new BadRequestException(
        'Вы можете оставить отзыв на следующий день после аренды',
      );
    }

    if (!rentalRecord) {
      throw new ForbiddenException(
        'Вы можете оставить отзыв только если вы арендовали данный коворкинг',
      );
    }

    const existingFeedback =
      await this.feedbackRepository.getByUserAndCoworking(userId, coworkingId);

    if (existingFeedback) {
      throw new ConflictException(
        'Вы можете оставить только 1 отзыв на коворкинг',
      );
    }

    return await this.feedbackRepository.createFeedback(
      userId,
      coworkingId,
      dto.feedbackText,
      dto.rating,
    );
  }

  async updateFeedback(
    feedbackId: number,
    userId: string,
    userRole: string,
    dto: FeedbackDto,
  ) {
    const user = await this.userRepository.getUserById(userId);

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    const feedback = await this.feedbackRepository.getFeedbackById(feedbackId);

    if (!feedback) {
      throw new NotFoundException('Отзыв не найден');
    }

    if (feedback.userId !== userId && userRole !== Role.administrator) {
      throw new ForbiddenException('Вы можете изменять только свои отзывы');
    }

    return await this.feedbackRepository.updateFeedback(
      feedbackId,
      dto.feedbackText,
      dto.rating,
    );
  }

  async deleteFeedback(feedbackId: number, userId: string, userRole: string) {
    const feedback = await this.feedbackRepository.getFeedbackById(feedbackId);

    if (!feedback) {
      throw new NotFoundException('Отзыв не найден');
    }

    if (feedback.userId !== userId && userRole !== Role.administrator) {
      throw new ForbiddenException('Вы можете удалять только свои отзывы');
    }

    await this.feedbackRepository.deleteFeedback(feedbackId);

    return { message: 'Отзыв удалён' };
  }
}
