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
} from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { FeedbackDto } from '../dto/feedback.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator';
import { ReactionType } from '@prisma/client';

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
}
