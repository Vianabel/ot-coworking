import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateFacilityCategoryDto,
  UpdateFacilityCategoryDto,
} from '../dto/facility_category.dto';
import { FacilityCategoryRepository } from './facility_category.repository';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class FacilityCategoryService {
  constructor(
    private facilityCategoryRepository: FacilityCategoryRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(FacilityCategoryService.name);
  }

  @LogExecution()
  async getFacilityCategories(userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'facility_category',
      'get_all',
      userRole,
      async () => {
        this.logger.info('Получение списка всех категорий оборудования');
        const categories =
          await this.facilityCategoryRepository.getFacilityCategories();
        this.logger.debug(
          `Получено ${categories.length} категорий оборудования`,
        );
        return categories;
      },
    );
  }

  @LogExecution()
  async getFacilityCategoryById(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'facility_category',
      'get_by_id',
      userRole,
      async () => {
        this.logger.info(`Поиск категории оборудования с ID: ${id}`);
        const category =
          await this.facilityCategoryRepository.getFacilityCategoryById(id);

        if (!category) {
          this.logger.warn(`Категория оборудования с ID ${id} не найдена`);
          throw new NotFoundException('Категория оборудования не найдена');
        }

        this.logger.debug(`Найдена категория оборудования: ${category.name}`);
        return category;
      },
    );
  }

  @LogExecution()
  async createFacilityCategory(
    dto: CreateFacilityCategoryDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_category',
      'create',
      userRole,
      async () => {
        this.logger.info(`Создание новой категории оборудования: ${dto.name}`);
        const existingCategory =
          await this.facilityCategoryRepository.getFacilityCategoryByName(
            dto.name,
          );

        if (existingCategory) {
          this.logger.warn(
            `Категория оборудования "${dto.name}" уже существует`,
          );
          throw new ConflictException('Категория оборудования уже существует');
        }

        const result =
          await this.facilityCategoryRepository.createFacilityCategory(
            dto.name,
          );

        this.logger.info(
          `Категория оборудования "${dto.name}" успешно создана с ID: ${result.id}`,
        );
        return result;
      },
    );
  }

  @LogExecution()
  async updateFacilityCategory(
    id: number,
    dto: UpdateFacilityCategoryDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_category',
      'update',
      userRole,
      async () => {
        this.logger.info(
          `Обновление категории оборудования ID: ${id}, новое имя: ${dto.name}`,
        );
        const existingCategory =
          await this.facilityCategoryRepository.getFacilityCategoryById(id);

        if (!existingCategory) {
          this.logger.warn(
            `Категория оборудования с ID ${id} не найдена для обновления`,
          );
          throw new NotFoundException('Категория оборудования не найдена');
        }

        const duplicateCategory =
          await this.facilityCategoryRepository.getFacilityCategoryByName(
            dto.name,
          );

        if (duplicateCategory) {
          this.logger.warn(
            `Категория оборудования "${dto.name}" уже существует (дубликат)`,
          );
          throw new ConflictException(
            'Категория оборудования с таким именем существует',
          );
        }

        const result =
          await this.facilityCategoryRepository.updateFacilityCategory(
            id,
            dto.name,
          );

        this.logger.info(`Категория оборудования ID: ${id} успешно обновлена`);
        return result;
      },
    );
  }

  @LogExecution()
  async deleteFacilityCategory(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<{ message: string }>(
      'facility_category',
      'delete',
      userRole,
      async () => {
        this.logger.info(`Удаление категории оборудования ID: ${id}`);
        const existingCategory =
          await this.facilityCategoryRepository.getFacilityCategoryById(id);

        if (!existingCategory) {
          this.logger.warn(
            `Категория оборудования с ID ${id} не найдена для удаления`,
          );
          throw new NotFoundException('Категория оборудования не найдена');
        }

        await this.facilityCategoryRepository.deleteFacilityCategory(id);

        this.logger.info(`Категория оборудования ID: ${id} успешно удалена`);
        return { message: 'Категория оборудования удалена' };
      },
    );
  }
}
