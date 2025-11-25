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
import { FeedbackService } from '../services/feedback.service';
import { FeedbackDto } from '../dto/feedback.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('feedback')
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('/coworking/:id')
  @ApiOperation({ summary: 'Получить отзывы по коворкингу' })
  @ApiResponse({ status: 200, description: 'Отзывы успешно получены' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async getFeedbacksByCoworking(
    @Param('id') coworkingId: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
    @Query('userName') userName?: string,
  ) {
    return this.feedbackService.getFeedbacksByCoworking(
      coworkingId,
      page,
      limit,
      search,
      userName,
    );
  }

  @Post('/coworking/:id')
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
  ) {
    const userId: string = req.user.id;
    return this.feedbackService.createFeedback(userId, dto, coworkingId);
  }

  @Patch('/:id')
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
  ) {
    const userId: string = req.user.id;
    const userRole: string = req.user.role;
    return this.feedbackService.updateFeedback(
      feedbackId,
      userId,
      userRole,
      dto,
    );
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Удалить отзыв по ID' })
  @ApiResponse({ status: 200, description: 'Отзыв успешно удалён' })
  @ApiResponse({ status: 404, description: 'Отзыв с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для удаления отзыва',
  })
  async deleteFeedback(@Param('id') feedbackId: number, @Req() req: any) {
    const userId: string = req.user.id;
    const userRole: string = req.user.role;
    return this.feedbackService.deleteFeedback(feedbackId, userId, userRole);
  }
}
