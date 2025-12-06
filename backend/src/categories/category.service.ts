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
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class CategoryService {
  constructor(
    private categoryRepository: CategoryRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(CategoryService.name);
  }

  @LogExecution()
  async getCategories(userRole: string = 'anonymous'): Promise<Category[]> {
    return this.metricsService.trackOperation<Category[]>(
      'category',
      'get_all',
      userRole,
      async () => {
        this.logger.info('Getting all categories', { userRole });
        return this.categoryRepository.getCategories();
      },
    );
  }

  @LogExecution()
  async getCategoryById(
    id: number,
    userRole: string = 'anonymous',
  ): Promise<Category> {
    return this.metricsService.trackOperation<Category>(
      'category',
      'get_by_id',
      userRole,
      async () => {
        this.logger.info(`Getting category by ID: ${id}`, { userRole });
        const category = await this.categoryRepository.getCategoryById(id);

        if (!category) {
          this.logger.warn(`Category with ID ${id} not found`, { userRole });
          throw new NotFoundException(`Category with id ${id} not found`);
        }

        this.logger.debug(`Found category: ${category.name}`, { userRole });
        return category;
      },
    );
  }

  @LogExecution()
  async createCategory(
    dto: CreateCategoryDto,
    userRole: string = 'anonymous',
  ): Promise<Category> {
    return this.metricsService.trackOperation<Category>(
      'category',
      'create',
      userRole,
      async () => {
        this.logger.info(`Creating new category: ${dto.name}`, { userRole });

        const existingCategory =
          await this.categoryRepository.getCategoryByName(dto.name);

        if (existingCategory) {
          this.logger.warn(`Category "${dto.name}" already exists`, {
            userRole,
          });
          throw new ConflictException('This category already exists');
        }

        const result = await this.categoryRepository.createCategory(dto.name);
        this.logger.info(
          `Category "${dto.name}" successfully created with ID: ${result.id}`,
          { userRole },
        );

        return result;
      },
    );
  }

  @LogExecution()
  async updateCategory(
    id: number,
    dto: UpdateCategoryDto,
    userRole: string = 'anonymous',
  ): Promise<Category> {
    return this.metricsService.trackOperation<Category>(
      'category',
      'update',
      userRole,
      async () => {
        this.logger.info(`Updating category ID: ${id}, new name: ${dto.name}`, {
          userRole,
        });

        const existingCategory =
          await this.categoryRepository.getCategoryById(id);

        if (!existingCategory) {
          this.logger.warn(`Category with ID ${id} not found for update`, {
            userRole,
          });
          throw new NotFoundException('Category not found');
        }

        if (existingCategory.name === dto.name) {
          this.logger.debug(`Category name unchanged for ID: ${id}`, {
            userRole,
          });
          return existingCategory;
        }

        const duplicateCategory =
          await this.categoryRepository.getCategoryByName(dto.name);

        if (duplicateCategory) {
          this.logger.warn(
            `Category "${dto.name}" already exists (duplicate)`,
            { userRole },
          );
          throw new ConflictException('This category already exists');
        }

        const result = await this.categoryRepository.updateCategory(
          id,
          dto.name,
        );
        this.logger.info(`Category ID: ${id} successfully updated`, {
          userRole,
        });
        return result;
      },
    );
  }

  @LogExecution()
  async deleteCategory(
    id: number,
    userRole: string = 'anonymous',
  ): Promise<{ message: string }> {
    return this.metricsService.trackOperation<{ message: string }>(
      'category',
      'delete',
      userRole,
      async () => {
        this.logger.info(`Deleting category ID: ${id}`, { userRole });

        const existingCategory =
          await this.categoryRepository.getCategoryById(id);

        if (!existingCategory) {
          this.logger.warn(`Category with ID ${id} not found for deletion`, {
            userRole,
          });
          throw new NotFoundException('Category not found');
        }

        await this.categoryRepository.deleteCategory(id);
        this.logger.info(`Category ID: ${id} successfully deleted`, {
          userRole,
        });

        return { message: 'Category successfully deleted' };
      },
    );
  }
}
