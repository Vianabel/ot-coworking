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
import { FacilityCategoryService } from './facility_category.service';
import {
  CreateFacilityCategoryDto,
  UpdateFacilityCategoryDto,
} from '../dto/facility_category.dto';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';

@ApiTags('facility-categories')
@Controller('facility-categories')
export class FacilityCategoryController {
  constructor(
    private readonly facilityCategoryService: FacilityCategoryService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FacilityCategoryController.name);
  }

  @Get()
  @LogExecution()
  @ApiOperation({ summary: 'Получить все категории оборудования' })
  @ApiResponse({
    status: 200,
    description: 'Список категорий оборудования успешно получен',
  })
  async getFacilityCategories() {
    this.logger.info(
      'GET /facility-categories - Запрос всех категорий оборудования',
    );
    return this.facilityCategoryService.getFacilityCategories();
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить категорию оборудования по ID' })
  @ApiResponse({ status: 200, description: 'Категория оборудования найдена' })
  @ApiResponse({
    status: 404,
    description: 'Категория оборудования с таким ID не найдена',
  })
  async getFacilityCategoryById(@Param('id', new ParseIntPipe()) id: number) {
    this.logger.info(
      `GET /facility-categories/${id} - Запрос категории оборудования по ID`,
    );
    return this.facilityCategoryService.getFacilityCategoryById(id);
  }

  @Post()
  @LogExecution()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Добавить новую категорию оборудования' })
  @ApiBody({ type: CreateFacilityCategoryDto })
  @ApiResponse({
    status: 201,
    description: 'Категория оборудования успешно создана',
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createFacilityCategory(@Body() dto: CreateFacilityCategoryDto) {
    this.logger.info(
      'POST /facility-categories - Создание новой категории оборудования',
      {
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityCategoryService.createFacilityCategory(dto);
  }

  @Put('/:id')
  @LogExecution()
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
    this.logger.info(
      `PUT /facility-categories/${id} - Обновление категории оборудования`,
      {
        id,
        dto: sanitizeDto(dto),
      },
    );
    return this.facilityCategoryService.updateFacilityCategory(id, dto);
  }

  @Delete('/:id')
  @LogExecution()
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
    this.logger.info(
      `DELETE /facility-categories/${id} - Удаление категории оборудования`,
    );
    return this.facilityCategoryService.deleteFacilityCategory(id);
  }
}
