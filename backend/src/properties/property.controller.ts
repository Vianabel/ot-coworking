import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { PropertyService } from './property.service';
import { CreatePropertyDto, UpdatePropertyDto } from '../dto/property.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';

@ApiTags('properties')
@Controller('properties')
export class PropertyController {
  constructor(
    private readonly propertyService: PropertyService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PropertyController.name);
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить список свойств по ID типа оборудования' })
  @ApiResponse({ status: 200, description: 'Список свойств успешно получен' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async getPropertiesByFacilityType(
    @Param('id', new ParseIntPipe()) facilityTypeId: number,
  ) {
    this.logger.info(
      `GET /properties/${facilityTypeId} - Запрос свойств по типу оборудования`,
    );
    return this.propertyService.getPropertiesByFacilityType(facilityTypeId);
  }

  @Get('/item/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить свойство по ID' })
  @ApiResponse({ status: 200, description: 'Свойство успешно найдено' })
  @ApiResponse({ status: 404, description: 'Свойство с таким ID не найдено' })
  async getPropertyById(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(`GET /properties/item/${id} - Запрос свойства по ID`);
    return this.propertyService.getPropertyById(id);
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Создать новое свойство для типа оборудования' })
  @ApiBody({ type: CreatePropertyDto })
  @ApiResponse({ status: 201, description: 'Свойство успешно создано' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createProperty(@Body() dto: CreatePropertyDto) {
    this.logger.info('POST /properties - Создание нового свойства', {
      dto: sanitizeDto(dto),
    });
    return this.propertyService.createProperty(dto);
  }

  @Put('/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить свойство для типа оборудования по ID' })
  @ApiBody({ type: UpdatePropertyDto })
  @ApiResponse({ status: 200, description: 'Свойство успешно обновлено' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({ status: 404, description: 'Свойство с таким ID не найдено' })
  async updateProperty(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdatePropertyDto,
  ) {
    this.logger.info(`PUT /properties/${id} - Обновление свойства`, {
      id,
      dto: sanitizeDto(dto),
    });
    return this.propertyService.updateProperty(id, dto);
  }

  @Delete('/:id')
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Удалить свойство из типа оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Свойство успешно удалено' })
  @ApiResponse({ status: 404, description: 'Свойство с таким ID не найдено' })
  async deleteProperty(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(`DELETE /properties/${id} - Удаление свойства`);
    return this.propertyService.deleteProperty(id);
  }
}
