import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  ValidationPipe,
  UsePipes,
  Delete,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { FeedbackDto } from '../dto/feedback.dto';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator';
import { ReactionType } from '@prisma/client';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  CreateFeedbackWithMediaDto,
  UpdateFeedbackWithMediaDto,
} from '../dto/feedback-with-media.dto';

@ApiTags('feedback')
@Controller('feedback')
export class FeedbackController {
  constructor(
    private readonly feedbackService: FeedbackService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FeedbackController.name);
  }

  @Get('/coworking/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить отзывы по коворкингу' })
  @ApiResponse({ status: 200, description: 'Отзывы успешно получены' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async getFeedbacksByCoworking(
    @Param('id') coworkingId: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
    @Query('userName') userName?: string,
    @UserRole() userRole?: string,
    @Req() req?: any,
  ) {
    const userId = req?.user?.id;

    this.logger.info(
      `GET /feedback/coworking/${coworkingId} - Запрос отзывов коворкинга`,
      {
        coworkingId,
        page,
        limit,
        search,
        userName,
        userRole,
        userId,
      },
    );

    return this.feedbackService.getFeedbacksByCoworking(
      coworkingId,
      page,
      limit,
      search,
      userName,
      userRole,
      userId,
    );
  }

  @Post('/coworking/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить отзыв к коворкингу по ID' })
  @ApiBody({ type: FeedbackDto })
  @ApiResponse({ status: 201, description: 'Отзыв успешно добавлен' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных отзыва' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для добавления отзыва',
  })
  async createFeedback(
    @Body() dto: FeedbackDto,
    @Req() req: any,
    @Param('id') coworkingId: number,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user.id;
    this.logger.info(
      `POST /feedback/coworking/${coworkingId} - Создание отзыва для коворкинга`,
      {
        userId,
        coworkingId,
        userRole,
        dto: sanitizeDto(dto),
      },
    );
    return this.feedbackService.createFeedback(
      userId,
      dto,
      coworkingId,
      userRole,
    );
  }

  @Patch('/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить отзыв по ID' })
  @ApiBody({ type: FeedbackDto })
  @ApiResponse({ status: 200, description: 'Отзыв успешно обновлён' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных отзыва' })
  @ApiResponse({ status: 404, description: 'Отзыв с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для обновления отзыва',
  })
  async updateFeedback(
    @Param('id') feedbackId: number,
    @Body() dto: FeedbackDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user.id;
    const userRoleFromReq: string = req.user.role;
    this.logger.info(`PATCH /feedback/${feedbackId} - Обновление отзыва`, {
      userId,
      userRole: userRoleFromReq,
      feedbackId,
      dto: sanitizeDto(dto),
    });
    return this.feedbackService.updateFeedback(
      feedbackId,
      userId,
      userRoleFromReq,
      dto,
      userRole,
    );
  }

  @Post('/:id/toggle-like')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Поставить/убрать лайк' })
  async toggleLike(@Param('id') feedbackId: number, @Req() req: any) {
    const userId: string = req.user.id;
    return this.feedbackService.toggleReaction(
      feedbackId,
      userId,
      ReactionType.LIKE,
    );
  }

  @Post('/:id/toggle-dislike')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Поставить/убрать дизлайк' })
  async toggleDislike(@Param('id') feedbackId: number, @Req() req: any) {
    const userId: string = req.user.id;
    return this.feedbackService.toggleReaction(
      feedbackId,
      userId,
      ReactionType.DISLIKE,
    );
  }

  @Delete('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить отзыв по ID' })
  @ApiResponse({ status: 200, description: 'Отзыв успешно удалён' })
  @ApiResponse({ status: 404, description: 'Отзыв с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для удаления отзыва',
  })
  async deleteFeedback(
    @Param('id') feedbackId: number,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user.id;
    const userRoleFromReq: string = req.user.role;
    this.logger.info(`DELETE /feedback/${feedbackId} - Удаление отзыва`, {
      userId,
      userRole: userRoleFromReq,
      feedbackId,
    });
    return this.feedbackService.deleteFeedback(
      feedbackId,
      userId,
      userRoleFromReq,
      userRole,
    );
  }

  @Post('/coworking/:id/with-media')
  @LogExecution()
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'photos', maxCount: 5 },
      { name: 'video', maxCount: 1 },
    ]),
  )
  @ApiOperation({ summary: 'Добавить отзыв с медиа к коворкингу' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        feedbackText: { type: 'string' },
        rating: { type: 'string' }, // Изменяем на string
        photos: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          maxItems: 5,
        },
        video: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['feedbackText', 'rating'],
    },
  })
  async createFeedbackWithMedia(
    @UploadedFiles()
    files: { photos?: Express.Multer.File[]; video?: Express.Multer.File[] },
    @Body() dto: any, // Временно any
    @Req() req: any,
    @Param('id') coworkingId: number,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user.id;

    this.logger.info(
      `POST /feedback/coworking/${coworkingId}/with-media - Получены данные`,
      {
        userId,
        coworkingId,
        userRole,
        dto: JSON.stringify(dto),
        photoCount: files.photos?.length || 0,
        hasVideo: !!files.video,
      },
    );

    // Преобразуем DTO
    const parsedDto: CreateFeedbackWithMediaDto = {
      feedbackText: dto.feedbackText,
      rating: dto.rating,
    };

    return this.feedbackService.createFeedbackWithMedia(
      userId,
      parsedDto,
      coworkingId,
      files,
      userRole,
    );
  }

  @Patch('/:id/with-media')
  @LogExecution()
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'photos', maxCount: 5 },
      { name: 'video', maxCount: 1 },
    ]),
  )
  @ApiOperation({ summary: 'Обновить отзыв с медиа по ID' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        feedbackText: { type: 'string' },
        rating: { type: 'string' },
        deletedMediaIds: {
          type: 'string',
          description: 'JSON массив ID медиа для удаления',
        },
        photos: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          maxItems: 5,
        },
        video: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async updateFeedbackWithMedia(
    @UploadedFiles()
    files: { photos?: Express.Multer.File[]; video?: Express.Multer.File[] },
    @Body() dto: any,
    @Param('id') feedbackId: number,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user.id;
    const userRoleFromReq: string = req.user.role;

    // Преобразуем DTO
    const parsedDto: UpdateFeedbackWithMediaDto = {
      feedbackText: dto.feedbackText,
      rating: dto.rating, // Оставляем как string
      deletedMediaIds: dto.deletedMediaIds,
    };

    return this.feedbackService.updateFeedbackWithMedia(
      feedbackId,
      userId,
      userRoleFromReq,
      parsedDto,
      files,
      userRole,
    );
  }

  @Get('canleave/:id')
  @LogExecution()
  async canLeaveFeedback(
    @Param('id') coworkingId: number,
    @Req() req: any,
  ): Promise<boolean> {
    const userId: string = req.user.id;
    return this.feedbackService.canLeaveFeedback(coworkingId, userId);
  }
}
