import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put, Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FacilityTypeService } from './facility-type.service';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../dto/facility-type.dto';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('facility-types')
export class FacilityTypeController {
  constructor(private readonly facilityTypeService: FacilityTypeService) {}

  @Get()
  @ApiOperation({ summary: 'Получить типы оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования успешно получен',
  })
  async getFacilityTypes(
      @Query('page') page: number = 1,
      @Query('limit') limit: number = 12,
  ) {
    return this.facilityTypeService.getFacilityTypes(page, limit);
  }

  @Get('/all')
  @ApiOperation({ summary: 'Получить все типы оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования успешно получен',
  })
  async getAllFacilityTypes() {
    return this.facilityTypeService.getAllFacilityTypes();
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Получить тип оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Тип оборудования найден' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async getFacilityTypeById(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityTypeService.getFacilityTypeById(id);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новый тип оборудования' })
  @ApiBody({ type: CreateFacilityTypeDto })
  @ApiResponse({ status: 201, description: 'Тип оборудования успешно создан' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createFacilityType(@Body() dto: CreateFacilityTypeDto) {
    return this.facilityTypeService.createFacilityType(dto);
  }

  @Put('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить тип оборудования по ID' })
  @ApiBody({ type: UpdateFacilityTypeDto })
  @ApiResponse({
    status: 200,
    description: 'Тип оборудования успешно обновлён',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async updateFacilityType(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateFacilityTypeDto,
  ) {
    return this.facilityTypeService.updateFacilityType(id, dto);
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Удалить тип оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Тип оборудования успешно удалён' })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования с таким ID не найден',
  })
  async deleteFacilityType(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityTypeService.deleteFacilityType(id);
  }

  @Get('/coworking/:id')
  @ApiOperation({ summary: 'Получить типы оборудования по ID коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Список типов оборудования для коворкинга успешно получен',
  })
  getFacilityTypesByCoworkingId(@Param('id', ParseIntPipe) id: number) {
    return this.facilityTypeService.getFacilityTypesByCoworkingId(id);
  }

  @Post('/coworking')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить тип оборудования к коворкингу' })
  @ApiBody({ type: AddFacilityToCoworkingDto })
  @ApiResponse({
    status: 201,
    description: 'Тип оборудования успешно добавлен к коворкингу',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  addFacilityToCoworking(@Body() dto: AddFacilityToCoworkingDto) {
    return this.facilityTypeService.addFacilityToCoworking(dto);
  }

  @Put('/coworking/quantity')
  @ApiOperation({ summary: 'Обновить количество оборудования в коворкинге' })
  @ApiBody({ type: UpdateFacilityQuantityDto })
  @ApiResponse({
    status: 200,
    description: 'Количество оборудования успешно обновлено',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @UsePipes(new ValidationPipe())
  updateFacilityQuantity(@Body() dto: UpdateFacilityQuantityDto) {
    return this.facilityTypeService.updateFacilityQuantity(dto);
  }

  @Delete('/coworking/:coworkingId/:facilityTypeId')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Удалить тип оборудования из коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Тип оборудования успешно удалён из коворкинга',
  })
  @ApiResponse({
    status: 404,
    description: 'Тип оборудования или коворкинг не найден',
  })
  async deleteFacilityFromCoworking(
    @Param('coworkingId', ParseIntPipe) coworkingId: number,
    @Param('facilityTypeId', ParseIntPipe) facilityTypeId: number,
  ) {
    return this.facilityTypeService.deleteFacilityFromCoworking(
      coworkingId,
      facilityTypeId,
    );
  }
}
