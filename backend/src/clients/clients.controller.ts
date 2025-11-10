import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ClientInfoDto } from '../dto/clients.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('profiles')
@Controller('profiles')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @ApiOperation({ summary: 'Получение профиля пользователя' })
  @ApiResponse({ status: 200, description: 'Профиль успешно получен' })
  @ApiResponse({ status: 401, description: 'Пользователь не авторизован' })
  @ApiResponse({ status: 404, description: 'Профиль не найден' })
  async getProfile(@Req() req: any) {
    try {
      const clientId = req.user?.id;
      console.log(req.user);
      console.log(clientId);
      if (!clientId) throw new UnauthorizedException();
      return await this.clientsService.getProfile(clientId);
    } catch (err) {
      console.error('getProfile error', err);
      throw err;
    }
  }

  @Patch('/edit')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Изменить профиль пользователя' })
  @ApiBody({ type: ClientInfoDto })
  @ApiResponse({ status: 200, description: 'Профиль успешно обновлён' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({ status: 401, description: 'Пользователь не авторизован' })
  @ApiResponse({ status: 404, description: 'Профиль не найден' })
  async editProfile(@Body() dto: ClientInfoDto, @Req() req: any) {
    const roleId = req.user.id;
    return this.clientsService.editProfile(roleId, dto);
  }
}
