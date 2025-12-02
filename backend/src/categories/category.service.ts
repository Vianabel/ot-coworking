import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { CategoryRepository } from './category.repository';
import { Category } from '@prisma/client';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';

@Injectable()
export class CategoryService {
  constructor(
    private categoryRepository: CategoryRepository,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(CategoryService.name);
  }

  @LogExecution()
  async getCategories(): Promise<Category[]> {
    this.logger.info('Получение списка всех категорий');
    return this.categoryRepository.getCategories();
  }

  @LogExecution()
  async getCategoryById(id: number): Promise<Category> {
    this.logger.info(`Поиск категории с ID: ${id}`);
    const category = await this.categoryRepository.getCategoryById(id);
    if (!category) {
      this.logger.warn(`Категория с ID ${id} не найдена`);
      throw new NotFoundException(`Категория с таким id ${id} не найдена`);
    }
    this.logger.debug(`Найдена категория: ${category.name}`);
    return category;
  }

  @LogExecution()
  async createCategory(dto: CreateCategoryDto): Promise<Category> {
    this.logger.info(`Создание новой категории: ${dto.name}`);
    const existingCategory = await this.categoryRepository.getCategoryByName(
      dto.name,
    );

    if (existingCategory) {
      this.logger.warn(`Категория "${dto.name}" уже существует`);
      throw new ConflictException('Эта категория уже существует');
    }

    const result = await this.categoryRepository.createCategory(dto.name);
    this.logger.info(
      `Категория "${dto.name}" успешно создана с ID: ${result.id}`,
    );
    return result;
  }

  @LogExecution()
  async updateCategory(id: number, dto: UpdateCategoryDto): Promise<Category> {
    this.logger.info(`Обновление категории ID: ${id}, новое имя: ${dto.name}`);
    const existingCategory = await this.categoryRepository.getCategoryById(id);

    if (!existingCategory) {
      this.logger.warn(`Категория с ID ${id} не найдена для обновления`);
      throw new NotFoundException('Категория не найдена');
    }

    const duplicateCategory = await this.categoryRepository.getCategoryByName(
      dto.name,
    );

    if (duplicateCategory) {
      this.logger.warn(`Категория "${dto.name}" уже существует (дубликат)`);
      throw new ConflictException('Эта категория уже существует');
    }

    const result = await this.categoryRepository.updateCategory(id, dto.name);
    this.logger.info(`Категория ID: ${id} успешно обновлена`);
    return result;
  }

  @LogExecution()
  async deleteCategory(id: number): Promise<{ message: string }> {
    this.logger.info(`Удаление категории ID: ${id}`);
    const existingCategory = await this.categoryRepository.getCategoryById(id);

    if (!existingCategory) {
      this.logger.warn(`Категория с ID ${id} не найдена для удаления`);
      throw new NotFoundException('Категория не найдена');
    }

    await this.categoryRepository.deleteCategory(id);
    this.logger.info(`Категория ID: ${id} успешно удалена`);
    return { message: 'Категория успешно удалена' };
  }
}
