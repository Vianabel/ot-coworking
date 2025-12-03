import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UsePipes,
  ValidationPipe,
  Req,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { sanitizeDto } from '../utils/sanitize.util';
import { UserRole } from '../decorators/user-role.decorator'; // Импортируем новый декоратор

@ApiTags('categories')
@Controller('categories')
export class CategoryController {
  constructor(
    private readonly categoryService: CategoryService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(CategoryController.name);
  }

  @Get()
  @LogExecution()
  @ApiOperation({ summary: 'Получить все категории' })
  @ApiResponse({ status: 200, description: 'Список категорий успешно получен' })
  async getCategories(@UserRole() userRole: string) {
    // Используем декоратор
    this.logger.info('GET /categories - Запрос на получение всех категорий', {
      userRole,
    });
    return this.categoryService.getCategories(userRole);
  }

  @Get('/:id')
  @LogExecution()
  @ApiOperation({ summary: 'Получить категорию по ID' })
  @ApiResponse({ status: 200, description: 'Категория успешно найдена' })
  @ApiResponse({ status: 404, description: 'Категория с таким ID не найдена' })
  async getCategoryById(
    @Param('id', new ParseIntPipe()) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`GET /categories/${id} - Запрос категории по ID`, {
      userRole,
    });
    return this.categoryService.getCategoryById(id, userRole);
  }

  @Post()
  @LogExecution()
  @ApiBearerAuth()
  @UsePipes(new ValidationPipe())
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Добавить категорию' })
  @ApiBody({ type: CreateCategoryDto })
  @ApiResponse({ status: 201, description: 'Категория успешно создана' })
  @ApiResponse({ status: 400, description: 'Ошибка валидации данных' })
  async createCategory(
    @Body() dto: CreateCategoryDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info('POST /categories - Создание новой категории', {
      dto: sanitizeDto(dto),
      userRole,
    });
    return this.categoryService.createCategory(dto, userRole);
  }

  @Put('/:id')
  @LogExecution()
  @ApiBearerAuth()
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Обновить категорию' })
  @ApiBody({ type: UpdateCategoryDto })
  @ApiResponse({ status: 200, description: 'Категория успешно обновлена' })
  @ApiResponse({ status: 404, description: 'Категория с таким ID не найдена' })
  async updateCategory(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateCategoryDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`PUT /categories/${id} - Обновление категории`, {
      id,
      dto: sanitizeDto(dto),
      userRole,
    });
    return this.categoryService.updateCategory(id, dto, userRole);
  }

  @Delete('/:id')
  @LogExecution()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить категорию' })
  @ApiResponse({ status: 200, description: 'Категория успешно удалена' })
  @ApiResponse({ status: 404, description: 'Категория с таким ID не найдена' })
  async deleteCategory(
    @Param('id', new ParseIntPipe()) id: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info(`DELETE /categories/${id} - Удаление категории`, {
      userRole,
    });
    return this.categoryService.deleteCategory(id, userRole);
  }
}
