import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Category } from '@prisma/client';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class CategoryRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(CategoryRepository.name);
  }

  async getCategories(): Promise<Category[]> {
    return this.metricsService.trackDatabaseQuery<Category[]>(
      'category',
      'findMany',
      'category',
      async () => {
        this.logger.debug('Executing findMany query for categories');
        return this.prisma.category.findMany();
      },
    );
  }

  async getCategoryById(id: number): Promise<Category | null> {
    return this.metricsService.trackDatabaseQuery<Category | null>(
      'category',
      'findUnique',
      'category',
      async () => {
        this.logger.debug(`Finding category by ID: ${id}`);
        return this.prisma.category.findUnique({ where: { id } });
      },
    );
  }

  async getCategoryByName(name: string): Promise<Category | null> {
    return this.metricsService.trackDatabaseQuery<Category | null>(
      'category',
      'findUnique',
      'category',
      async () => {
        this.logger.debug(`Finding category by name: ${name}`);
        return this.prisma.category.findUnique({ where: { name } });
      },
    );
  }

  async createCategory(name: string): Promise<Category> {
    return this.metricsService.trackDatabaseQuery<Category>(
      'category',
      'create',
      'category',
      async () => {
        this.logger.debug(`Creating category with name: ${name}`);
        return this.prisma.category.create({ data: { name } });
      },
    );
  }

  async updateCategory(id: number, name: string): Promise<Category> {
    return this.metricsService.trackDatabaseQuery<Category>(
      'category',
      'update',
      'category',
      async () => {
        this.logger.debug(`Updating category ID ${id} to name: ${name}`);
        return this.prisma.category.update({
          where: { id },
          data: { name },
        });
      },
    );
  }

  async deleteCategory(id: number): Promise<Category> {
    return this.metricsService.trackDatabaseQuery<Category>(
      'category',
      'delete',
      'category',
      async () => {
        this.logger.debug(`Deleting category ID: ${id}`);
        return this.prisma.category.delete({ where: { id } });
      },
    );
  }
}
