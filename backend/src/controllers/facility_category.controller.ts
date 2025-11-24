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
import { FacilityCategoryService } from '../services/facility_category.service';
import {
  CreateFacilityCategoryDto,
  UpdateFacilityCategoryDto,
} from '../dto/facility_category.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('facility-categories')
@Controller('facility-categories')
export class FacilityCategoryController {
  constructor(
    private readonly facilityCategoryService: FacilityCategoryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Получить все категории оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список категорий оборудования успешно получен',
  })
  async getAllFacilityCategories() {
    return this.facilityCategoryService.getAllFacilityCategories();
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Получить категорию оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Категория оборудования найдена' })
  @ApiResponse({
    status: 404,
    description: 'Категория оборудования с таким ID не найдена',
  })
  async getFacilityCategoryById(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityCategoryService.getFacilityCategoryById(id);
  }

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новую категорию оборудования' })
  @ApiBody({ type: CreateFacilityCategoryDto })
  @ApiResponse({
    status: 201,
    description: 'Категория оборудования успешно создана',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createFacilityCategory(@Body() dto: CreateFacilityCategoryDto) {
    return this.facilityCategoryService.createFacilityCategory(dto);
  }

  @Put('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить категорию оборудования по ID' })
  @ApiBody({ type: UpdateFacilityCategoryDto })
  @ApiResponse({
    status: 200,
    description: 'Категория оборудования успешно обновлена',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  @ApiResponse({
    status: 404,
    description: 'Категория оборудования с таким ID не найдена',
  })
  async updateFacilityCategory(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateFacilityCategoryDto,
  ) {
    return this.facilityCategoryService.updateFacilityCategory(id, dto);
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Удалить категорию оборудования по ID' })
  @ApiResponse({
    status: 200,
    description: 'Категория оборудования успешно удалена',
  })
  @ApiResponse({
    status: 404,
    description: 'Категория оборудования с таким ID не найдена',
  })
  async deleteFacilityCategory(@Param('id', new ParseIntPipe()) id: number) {
    return this.facilityCategoryService.deleteFacilityCategory(id);
  }
}
