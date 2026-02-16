import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Param,
  ParseIntPipe,
  Delete,
  Req,
  Query,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator';

@ApiTags('coworkings')
@Controller('coworkings')
export class CoworkingController {
  constructor(
    private readonly coworkingService: CoworkingService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(CoworkingController.name);
  }

  @Get()
  @LogExecution()
  @ApiOperation({
    summary: 'Получить список коворкингов с фильтрами и пагинацией',
  })
  @ApiResponse({
    status: 200,
    description: 'Список коворкингов успешно получен',
  })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации параметров запроса',
  })
  async getFilteredCoworkings(
    @UserRole() userRole: string,
    @Query('capacity') capacity?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('city') city?: string,
    @Query('categoryId') categoryId?: string,
    @Query('facilityTypeIds') facilityTypeIds?: string,
    @Query('status') status?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radius') radius?: string,
    @Query('sort') sort?: string,
    @Query('take') take?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '12',
  ) {
    this.logger.info(
      'GET /coworkings - Запрос фильтрованного списка коворкингов',
      {
        userRole,
        filters: {
          capacity,
          minPrice,
          maxPrice,
          city,
          categoryId,
          facilityTypeIds,
          status,
          sort,
          take,
          page,
          limit,
        },
      },
    );

    const parsedFilters = {
      capacity: capacity ? parseInt(capacity, 10) : undefined,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      city,
      categoryId: categoryId ? parseInt(categoryId, 10) : undefined,
      facilityTypeIds: facilityTypeIds
        ? facilityTypeIds.split(',').map(Number)
        : [],
      status: status === 'true' ? true : status === 'false' ? false : undefined,
      lat: lat ? parseFloat(lat) : undefined,
      lng: lng ? parseFloat(lng) : undefined,
      radius: radius ? parseFloat(radius) : undefined,
      sort,
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 12,
      takeImages: take ? parseInt(take, 10) : undefined,
    };

    if (isNaN(parsedFilters.page) || parsedFilters.page < 1)
      parsedFilters.page = 1;
    if (isNaN(parsedFilters.limit) || parsedFilters.limit < 1)
      parsedFilters.limit = 12;

    return this.coworkingService.getFilteredCoworkings(
      parsedFilters,
      parsedFilters.page,
      parsedFilters.limit,
      userRole,
    );
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить коворкинг по ID' })
  @ApiResponse({ status: 200, description: 'Коворкинг найден' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async getCoworkingById(
    @Param('id', new ParseIntPipe()) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`GET /coworkings/${id} - Запрос коворкинга по ID`, {
      userRole,
    });
    return this.coworkingService.getCoworkingById(id, userRole);
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Добавить новый коворкинг' })
  @ApiBody({ type: CreateCoworkingDto })
  @ApiResponse({ status: 201, description: 'Коворкинг успешно создан' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных коворкинга',
  })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для создания коворкинга',
  })
  async createCoworking(
    @Req() req: any,
    @Body() dto: CreateCoworkingDto,
    @UserRole() userRole: string,
  ) {
    const userId: string = req.user?.id;
    this.logger.info('POST /coworkings - Создание нового коворкинга', {
      userId,
      userRole,
      dto: sanitizeDto(dto),
    });
    return this.coworkingService.createCoworking(userId, dto, userRole);
  }

  @Post('/:id/copy')
  @LogExecution()
  @ApiOperation({ summary: 'Создать копию коворкинга' })
  @ApiResponse({ status: 201, description: 'Копия коворкинга создана' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async copyCoworking(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: { locationId: number },
    @UserRole() userRole: string,
  ) {
    this.logger.info(`POST /coworkings/${id}/copy - Копирование коворкинга`, {
      userRole,
      originalId: id,
      locationId: body.locationId,
    });
    return this.coworkingService.copyCoworking(id, body.locationId, userRole);
  }

  @Put('/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Обновить данные коворкинга по ID' })
  @ApiBody({ type: UpdateCoworkingDto })
  @ApiResponse({ status: 200, description: 'Коворкинг успешно обновлён' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации данных коворкинга',
  })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для обновления коворкинга',
  })
  async updateCoworking(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateCoworkingDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`PUT /coworkings/${id} - Обновление коворкинга`, {
      userRole,
      id,
      dto: sanitizeDto(dto),
    });
    return this.coworkingService.updateCoworking(id, dto, userRole);
  }

  @Delete('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить коворкинг по ID' })
  @ApiResponse({ status: 200, description: 'Коворкинг успешно удалён' })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  @ApiResponse({
    status: 403,
    description: 'Недостаточно прав для удаления коворкинга',
  })
  async deleteCoworking(
    @Param('id', new ParseIntPipe()) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`DELETE /coworkings/${id} - Удаление коворкинга`, {
      userRole,
    });
    return this.coworkingService.deleteCoworking(id, userRole);
  }
}
