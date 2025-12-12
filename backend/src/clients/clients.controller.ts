import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ClientInfoDto } from '../dto/clients.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator';

@ApiTags('profiles')
@Controller('profiles')
export class ClientsController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(ClientsController.name);
  }

  @Get('me')
  @LogExecution()
  @ApiOperation({ summary: 'Получение текущего профиля' })
  @ApiResponse({ status: 200, description: 'Профиль успешно получен' })
  @ApiResponse({ status: 401, description: 'Пользователь не авторизован' })
  @ApiResponse({ status: 404, description: 'Профиль не найден' })
  async getProfile(@Req() req: any, @UserRole() userRole: string) {
    const userId: string = req.user?.id;
    this.logger.info(
      `GET /profiles/me - Запрос профиля пользователя ID: ${userId}`,
      { userRole },
    );
    return await this.clientsService.getProfile(userId, userRole);
  }

  @Patch('me')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновление текущего профиля' })
  @ApiBody({ type: ClientInfoDto })
  @ApiResponse({ status: 200, description: 'Профиль успешно обновлён' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({ status: 401, description: 'Пользователь не авторизован' })
  @ApiResponse({ status: 404, description: 'Профиль не найден' })
  async updateProfile(
    @Body() dto: ClientInfoDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user?.id;
    this.logger.info(
      `PATCH /profiles/me - Обновление профиля пользователя ID: ${userId}`,
      {
        userRole,
        dto: sanitizeDto(dto),
      },
    );
    return this.clientsService.updateProfile(userId, dto, userRole);
  }
}
