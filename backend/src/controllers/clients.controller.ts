import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ClientsService } from '../services/clients.service';
import { ClientInfoDto } from '../dto/clients.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('profiles')
@Controller('profiles')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Получение текущего профиля' })
  @ApiResponse({ status: 200, description: 'Профиль успешно получен' })
  @ApiResponse({ status: 401, description: 'Пользователь не авторизован' })
  @ApiResponse({ status: 404, description: 'Профиль не найден' })
  async getProfile(@Req() req: any) {
    const userId: string = req.user?.id;
    return await this.clientsService.getProfile(userId);
  }

  @Patch('me')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновление текущего профиля' })
  @ApiBody({ type: ClientInfoDto })
  @ApiResponse({ status: 200, description: 'Профиль успешно обновлён' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({ status: 401, description: 'Пользователь не авторизован' })
  @ApiResponse({ status: 404, description: 'Профиль не найден' })
  async updateProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const userId: string = req.user?.id;
    return this.clientsService.updateProfile(userId, dto);
  }
}
