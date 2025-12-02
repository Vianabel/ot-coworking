import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { LocationService } from './location.service';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';

@ApiTags('locations')
@Controller('locations')
export class LocationController {
  constructor(
    private readonly locationService: LocationService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(LocationController.name);
  }

  @Get()
  @LogExecution()
  @ApiOperation({
    summary: 'Получить список адресов с пагинацией и поиском',
    description: 'Поиск по стране, городу, улице и полному адресу',
  })
  @ApiResponse({ status: 200, description: 'Список адресов успешно получен' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации параметров пагинации',
  })
  async getLocations(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 8,
    @Query('search') search?: string,
  ) {
    this.logger.info('GET /locations - Запрос списка адресов', {
      page,
      limit,
      search,
    });
    return this.locationService.getLocations(page, limit, search);
  }

  @Get('/map')
  @LogExecution()
  @ApiOperation({
    summary: 'Получить минимальные данные коворкингов для карты',
  })
  @ApiResponse({ status: 200, description: 'Данные для карты' })
  async getLocationsForMap(@Query('bounds') bounds?: string) {
    this.logger.info('GET /locations/map - Запрос данных для карты', {
      bounds,
    });
    return this.locationService.getLocationsForMap(bounds);
  }

  @Get('/cities')
  @LogExecution()
  @ApiOperation({
    summary: 'Получить города для фильтра',
  })
  @ApiResponse({ status: 200, description: 'Данные для фильтра' })
  async getCities() {
    this.logger.info('GET /locations/cities - Запрос списка городов');
    return this.locationService.getCities();
  }

  @Get('/free/:coworkingId')
  @LogExecution()
  @ApiOperation({
    summary: 'Получить свободные адреса и текущий адрес коворкинга',
  })
  @ApiResponse({
    status: 200,
    description: 'Список свободных адресов успешно получен',
  })
  @ApiResponse({ status: 404, description: 'Коворкинг с таким ID не найден' })
  async getFreeLocations(
    @Param('coworkingId', new ParseIntPipe()) coworkingId: number,
  ) {
    this.logger.info(
      `GET /locations/free/${coworkingId} - Запрос свободных адресов для коворкинга`,
      {
        coworkingId,
      },
    );
    return this.locationService.getFreeLocations(coworkingId);
  }

  @Get('/free-new')
  @LogExecution()
  @ApiOperation({ summary: 'Получить свободные адреса для нового коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Список свободных адресов успешно получен',
  })
  async getFreeLocationsForNew() {
    this.logger.info(
      'GET /locations/free-new - Запрос свободных адресов для нового коворкинга',
    );
    return this.locationService.getFreeLocationsForNew();
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить адрес по ID' })
  @ApiResponse({ status: 200, description: 'Адрес успешно найдена' })
  @ApiResponse({ status: 404, description: 'Адрес с таким ID не найдена' })
  async getLocationById(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(`GET /locations/${id} - Запрос адреса по ID`);
    return this.locationService.getLocationById(id);
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новую адрес' })
  @ApiBody({ type: CreateLocationDto })
  @ApiResponse({ status: 201, description: 'Адрес успешно создан' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createLocation(@Body() dto: CreateLocationDto) {
    this.logger.info('POST /locations - Создание нового адреса', {
      dto: sanitizeDto(dto),
    });
    return this.locationService.createLocation(dto);
  }

  @Put('/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить адрес по ID' })
  @ApiBody({ type: UpdateLocationDto })
  @ApiResponse({ status: 200, description: 'Адрес успешно обновлен' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({ status: 404, description: 'Адрес с таким ID не найден' })
  async updateLocation(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateLocationDto,
  ) {
    this.logger.info(`PUT /locations/${id} - Обновление адреса`, {
      id,
      dto: sanitizeDto(dto),
    });
    return this.locationService.updateLocation(id, dto);
  }

  @Delete('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Удалить адрес по ID' })
  @ApiResponse({ status: 200, description: 'Адрес успешно удален' })
  @ApiResponse({ status: 404, description: 'Адрес с таким ID не найден' })
  async deleteLocation(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(`DELETE /locations/${id} - Удаление адреса`);
    return this.locationService.deleteLocation(id);
  }
}
