// src/favorite/favorite.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post, Query,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FavoriteService } from './favorite.service';
import { CreateFavoriteDto, DeleteFavoriteDto } from '../dto/favorite.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('favorites')
@ApiBearerAuth()
@Controller('favorites')
export class FavoriteController {
  constructor(private readonly favoriteService: FavoriteService) {}

  @Get()
  @ApiOperation({
    summary: 'Получить избранные коворкинги пользователя с пагинацией',
  })
  @ApiResponse({ status: 200, description: 'Список избранных коворкингов' })
  async getUserFavorites(
    @Req() req: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.favoriteService.getUserFavoritesPaginated(
      req.user.id,
      page,
      limit,
    );
  }

  @Get('all')
  @ApiOperation({
    summary: 'Получить все избранные коворкинги пользователя (без пагинации)',
  })
  @ApiResponse({
    status: 200,
    description: 'Список всех избранных коворкингов',
  })
  async getAllUserFavorites(@Req() req: any) {
    return this.favoriteService.getAllUserFavorites(req.user.id);
  }

  @Get('ids')
  @ApiOperation({ summary: 'Получить ID избранных коворкингов пользователя' })
  @ApiResponse({ status: 200, description: 'Список ID избранных коворкингов' })
  async getUserFavoriteIds(@Req() req: any) {
    return this.favoriteService.getUserFavoriteIds(req.user.id);
  }

  @Get('check/:coworkingId')
  @ApiOperation({ summary: 'Проверить, находится ли коворкинг в избранном' })
  @ApiResponse({ status: 200, description: 'Статус избранного' })
  async checkIsFavorite(
    @Req() req: any,
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
  ) {
    const isFavorite = await this.favoriteService.checkIsFavorite(
      req.user.id,
      coworkingId,
    );
    return { isFavorite };
  }

  @Get('count/:coworkingId')
  @ApiOperation({
    summary: 'Получить количество добавлений в избранное для коворкинга',
  })
  @ApiResponse({ status: 200, description: 'Количество избранных' })
  async getFavoriteCount(
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
  ) {
    const count = await this.favoriteService.getFavoriteCount(coworkingId);
    return { count };
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить коворкинг в избранное' })
  @ApiBody({ type: CreateFavoriteDto })
  @ApiResponse({ status: 201, description: 'Коворкинг добавлен в избранное' })
  @ApiResponse({ status: 404, description: 'Коворкинг не найден' })
  @ApiResponse({ status: 409, description: 'Коворкинг уже в избранном' })
  async addFavorite(@Body() dto: CreateFavoriteDto, @Req() req: any) {
    return this.favoriteService.addFavorite(req.user.id, dto);
  }

  @Delete()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Удалить коворкинг из избранного' })
  @ApiBody({ type: DeleteFavoriteDto })
  @ApiResponse({ status: 200, description: 'Коворкинг удален из избранного' })
  @ApiResponse({ status: 404, description: 'Коворкинг не найден в избранном' })
  async removeFavorite(@Body() dto: DeleteFavoriteDto, @Req() req: any) {
    return this.favoriteService.removeFavorite(req.user.id, dto);
  }

  @Delete(':coworkingId')
  @ApiOperation({ summary: 'Удалить коворкинг из избранного по ID' })
  @ApiResponse({ status: 200, description: 'Коворкинг удален из избранного' })
  @ApiResponse({ status: 404, description: 'Коворкинг не найден в избранном' })
  async removeFavoriteById(
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
    @Req() req: any,
  ) {
    return this.favoriteService.removeFavoriteById(req.user.id, coworkingId);
  }
}
