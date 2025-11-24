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
import { LocationService } from '../services/location.service';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('locations')
@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Get()
  @ApiOperation({ summary: 'Получить список адресов с пагинацией' })
  @ApiResponse({ status: 200, description: 'Список адресов успешно получен' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации параметров пагинации',
  })
  async getAllLocations(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 8,
  ) {
    return this.locationService.getAllLocations(page, limit);
  }

  @Get('/all')
  @ApiOperation({ summary: 'Получить все адреса (для поиска)' })
  @ApiResponse({
    status: 200,
    description: 'Список всех адресов успешно получен',
  })
  async getAllLocationsWithoutPagination() {
    return this.locationService.getAllLocationsWithoutPagination();
  }

  @Get('/free/:coworkingId')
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
    return this.locationService.getFreeLocations(coworkingId);
  }

  @Get('/free-new')
  @ApiOperation({ summary: 'Получить свободные адреса для нового коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Список свободных адресов успешно получен',
  })
  async getFreeLocationsForNew() {
    return this.locationService.getFreeLocationsForNew();
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Получить адрес по ID' })
  @ApiResponse({ status: 200, description: 'Адрес успешно найдена' })
  @ApiResponse({ status: 404, description: 'Адрес с таким ID не найдена' })
  async getLocationById(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.getLocationById(id);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новую адрес' })
  @ApiBody({ type: CreateLocationDto })
  @ApiResponse({ status: 201, description: 'Адрес успешно создан' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createLocation(@Body() dto: CreateLocationDto) {
    return this.locationService.createLocation(dto);
  }

  @Put('/:id')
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
    return this.locationService.updateLocation(id, dto);
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Удалить адрес по ID' })
  @ApiResponse({ status: 200, description: 'Адрес успешно удален' })
  @ApiResponse({ status: 404, description: 'Адрес с таким ID не найден' })
  async deleteLocation(@Param('id', new ParseIntPipe()) id: number) {
    return this.locationService.deleteLocation(id);
  }
}
