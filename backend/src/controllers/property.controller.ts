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
import { PropertyService } from '../services/property.service';
import { CreatePropertyDto, UpdatePropertyDto } from '../dto/property.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('properties')
@Controller('properties')
export class PropertyController {
  constructor(private readonly propertyService: PropertyService) {}

  @Get('/:id')
  @ApiOperation({ summary: 'Получить список свойств по ID типа оборудования' })
  @ApiResponse({ status: 200, description: 'Список свойств успешно получен' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async getPropertiesByFacilityType(
    @Param('id', new ParseIntPipe()) facilityTypeId: number,
  ) {
    return this.propertyService.getPropertiesByFacilityType(facilityTypeId);
  }

  @Get('/item/:id')
  @ApiOperation({ summary: 'Получить свойство по ID' })
  @ApiResponse({ status: 200, description: 'Свойство успешно найдено' })
  @ApiResponse({ status: 404, description: 'Свойство с таким ID не найдено' })
  async getPropertyById(@Param('id', new ParseIntPipe()) id: number) {
    return this.propertyService.getPropertyById(id);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Создать новое свойство для типа оборудования' })
  @ApiBody({ type: CreatePropertyDto })
  @ApiResponse({ status: 201, description: 'Свойство успешно создано' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createProperty(@Body() dto: CreatePropertyDto) {
    return this.propertyService.createProperty(dto);
  }

  @Put('/:id')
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
    return this.propertyService.updateProperty(id, dto);
  }

  @Delete('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Удалить свойство из типа оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Свойство успешно удалено' })
  @ApiResponse({ status: 404, description: 'Свойство с таким ID не найдено' })
  async deleteProperty(@Param('id', new ParseIntPipe()) id: number) {
    return this.propertyService.deleteProperty(id);
  }
}
