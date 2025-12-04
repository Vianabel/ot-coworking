import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FavoriteService } from './favorite.service';
import { CreateFavoriteDto } from '../dto/favorite.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator';

@ApiTags('favorites')
@ApiBearerAuth()
@Controller('favorites')
export class FavoriteController {
  constructor(
    private readonly favoriteService: FavoriteService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FavoriteController.name);
  }

  @Get()
  @LogExecution()
  @ApiOperation({
    summary: 'Получить избранные коворкинги (с поиском и пагинацией)',
  })
  @ApiResponse({ status: 200, description: 'Список избранных коворкингов' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getFavorites(
    @Req() req,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @UserRole() userRole: string,
  ) {
    const userId = req.user?.id;
    this.logger.info(
      'GET /favorites - Запрос избранных коворкингов пользователя',
      {
        userId,
        page,
        limit,
        search,
        userRole,
      },
    );

    const result = await this.favoriteService.getUserFavorites(
      userId,
      page,
      limit,
      search,
      userRole,
    );

    return result;
  }

  @Get('check/:coworkingId')
  @LogExecution()
  @ApiOperation({ summary: 'Проверить, находится ли коворкинг в избранном' })
  @ApiResponse({ status: 200, description: 'Статус избранного' })
  async checkIsFavorite(
    @Req() req: any,
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
    @UserRole() userRole: string,
  ) {
    const userId = req.user?.id;
    this.logger.info(
      `GET /favorites/check/${coworkingId} - Проверка коворкинга в избранном`,
      {
        userId,
        coworkingId,
        userRole,
      },
    );
    const isFavorite = await this.favoriteService.checkIsFavorite(
      userId,
      coworkingId,
      userRole,
    );
    return { isFavorite };
  }

  @Get('count/:coworkingId')
  @LogExecution()
  @ApiOperation({
    summary: 'Получить количество добавлений в избранное для коворкинга',
  })
  @ApiResponse({ status: 200, description: 'Количество избранных' })
  async getFavoriteCount(
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(
      `GET /favorites/count/${coworkingId} - Запрос количества избранных для коворкинга`,
      {
        coworkingId,
        userRole,
      },
    );
    const count = await this.favoriteService.getFavoriteCount(
      coworkingId,
      userRole,
    );
    return { count };
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить коворкинг в избранное' })
  @ApiBody({ type: CreateFavoriteDto })
  @ApiResponse({ status: 201, description: 'Коворкинг добавлен в избранное' })
  @ApiResponse({ status: 404, description: 'Коворкинг не найден' })
  @ApiResponse({ status: 409, description: 'Коворкинг уже в избранном' })
  async addFavorite(
    @Body() dto: CreateFavoriteDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    const userId = req.user?.id;
    this.logger.info('POST /favorites - Добавление коворкинга в избранное', {
      userId,
      userRole,
      dto: sanitizeDto(dto),
    });
    return this.favoriteService.addFavorite(userId, dto, userRole);
  }

  @Delete(':coworkingId')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить коворкинг из избранного по ID' })
  @ApiResponse({ status: 200, description: 'Коворкинг удален из избранного' })
  @ApiResponse({ status: 404, description: 'Коворкинг не найден в избранном' })
  async removeFavoriteById(
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    const userId = req.user?.id;
    this.logger.info(
      `DELETE /favorites/${coworkingId} - Удаление коворкинга из избранного`,
      {
        userId,
        coworkingId,
        userRole,
      },
    );
    return this.favoriteService.removeFavoriteById(
      userId,
      coworkingId,
      userRole,
    );
  }
}
