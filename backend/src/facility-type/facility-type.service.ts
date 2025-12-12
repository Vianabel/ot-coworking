import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../dto/facility-type.dto';
import { FacilityTypeRepository } from './facility-type.repository';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class FacilityTypeService {
  constructor(
    private facilityTypeRepository: FacilityTypeRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(FacilityTypeService.name);
  }

  @LogExecution()
  async getFacilityTypes(
    page: number = 1,
    limit: number = 12,
    userRole: string = 'anonymous',
    categoryId?: number,
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'get_all_paginated',
      userRole,
      async () => {
        this.logger.info('Получение списка типов оборудования', {
          userRole,
          page,
          limit,
          categoryId,
        });
        if (isNaN(page) || page < 1) page = 1;
        if (isNaN(limit) || limit < 1) limit = 12;

        const skip = (page - 1) * limit;
        const { facilityTypes, total } =
          await this.facilityTypeRepository.getFacilityTypesWithPagination(
            skip,
            limit,
            categoryId,
          );

        this.logger.info('Список типов оборудования получен', {
          userRole,
          total,
          page,
          totalPages: Math.ceil(total / limit),
          categoryId,
        });

        return {
          data: facilityTypes,
          total,
          page,
          totalPages: Math.ceil(total / limit),
        };
      },
    );
  }

  @LogExecution()
  async getAllFacilityTypes(userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'get_all',
      userRole,
      async () => {
        this.logger.info('Получение всех типов оборудования без пагинации', {
          userRole,
        });
        const result = await this.facilityTypeRepository.getAllFacilityTypes();
        this.logger.debug(`Получено ${result.length} типов оборудования`, {
          userRole,
        });
        return result;
      },
    );
  }

  @LogExecution()
  async getFacilityTypeById(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'get_by_id',
      userRole,
      async () => {
        this.logger.info(`Поиск типа оборудования с ID: ${id}`, { userRole });
        const facilityType =
          await this.facilityTypeRepository.getFacilityTypeById(id);

        if (!facilityType) {
          this.logger.warn(`Тип оборудования с ID ${id} не найден`, {
            userRole,
          });
          throw new NotFoundException('Тип оборудования не найден');
        }
        this.logger.debug(`Тип оборудования найден: ID ${id}`, { userRole });
        return facilityType;
      },
    );
  }

  @LogExecution()
  async createFacilityType(
    dto: CreateFacilityTypeDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'create',
      userRole,
      async () => {
        this.logger.info('Создание нового типа оборудования', {
          userRole,
          dto,
        });
        const facilityCategory = await this.facilityTypeRepository.findUnique(
          dto.facilityCategoryId,
        );

        if (!facilityCategory) {
          this.logger.warn(
            `Категория оборудования с ID ${dto.facilityCategoryId} не найдена`,
            { userRole },
          );
          throw new NotFoundException('Категория оборудования не найдена');
        }

        const result = await this.facilityTypeRepository.createFacilityType(
          dto.facilityCategoryId,
        );

        this.logger.info(`Тип оборудования успешно создан с ID: ${result.id}`, {
          userRole,
        });
        return result;
      },
    );
  }

  @LogExecution()
  async updateFacilityType(
    id: number,
    dto: UpdateFacilityTypeDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'update',
      userRole,
      async () => {
        this.logger.info(`Обновление типа оборудования ID: ${id}`, {
          userRole,
          id,
          dto,
        });
        const existingFacilityType =
          await this.facilityTypeRepository.getTypeById(id);

        if (!existingFacilityType) {
          this.logger.warn(
            `Тип оборудования с ID ${id} не найден для обновления`,
            { userRole },
          );
          throw new NotFoundException('Тип оборудования не найден');
        }

        const result = await this.facilityTypeRepository.updateFacilityType(
          id,
          dto.facilityCategoryId,
        );

        this.logger.info(`Тип оборудования ID: ${id} успешно обновлен`, {
          userRole,
        });
        return result;
      },
    );
  }

  @LogExecution()
  async deleteFacilityType(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<{ message: string }>(
      'facility_type',
      'delete',
      userRole,
      async () => {
        this.logger.info(`Удаление типа оборудования ID: ${id}`, { userRole });
        const existingFacilityType =
          await this.facilityTypeRepository.getTypeById(id);

        if (!existingFacilityType) {
          this.logger.warn(
            `Тип оборудования с ID ${id} не найден для удаления`,
            { userRole },
          );
          throw new NotFoundException('Тип оборудования не найден');
        }

        await this.facilityTypeRepository.deleteFacilityType(id);

        this.logger.info(`Тип оборудования ID: ${id} успешно удален`, {
          userRole,
        });
        return { message: 'Тип оборудования удалён' };
      },
    );
  }

  @LogExecution()
  async addFacilityToCoworking(
    dto: AddFacilityToCoworkingDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'add_to_coworking',
      userRole,
      async () => {
        this.logger.info('Добавление оборудования к коворкингу', {
          userRole,
          dto,
        });
        const result =
          await this.facilityTypeRepository.addFacilityToCoworking(dto);
        this.logger.info(
          `Оборудование добавлено к коворкингу ID: ${dto.coworkingId}`,
          { userRole },
        );
        return result;
      },
    );
  }

  @LogExecution()
  async updateFacilityQuantity(
    dto: UpdateFacilityQuantityDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'update_quantity',
      userRole,
      async () => {
        this.logger.info('Обновление количества оборудования', {
          userRole,
          dto,
        });
        const result =
          await this.facilityTypeRepository.updateFacilityQuantity(dto);
        this.logger.info(
          `Количество оборудования обновлено для коворкинга ID: ${dto.coworkingId}`,
          { userRole },
        );
        return result;
      },
    );
  }

  @LogExecution()
  async getFacilityTypesByCoworkingId(
    coworkingId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'facility_type',
      'get_by_coworking_id',
      userRole,
      async () => {
        this.logger.info(
          `Получение оборудования для коворкинга ID: ${coworkingId}`,
          { userRole },
        );
        const result =
          await this.facilityTypeRepository.getByCoworkingId(coworkingId);
        this.logger.debug(
          `Найдено ${result.length} типов оборудования для коворкинга ${coworkingId}`,
          { userRole },
        );
        return result;
      },
    );
  }

  @LogExecution()
  async deleteFacilityFromCoworking(
    coworkingId: number,
    facilityTypeId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<{ message: string }>(
      'facility_type',
      'delete_from_coworking',
      userRole,
      async () => {
        this.logger.info('Удаление оборудования из коворкинга', {
          userRole,
          coworkingId,
          facilityTypeId,
        });

        const relation =
          await this.facilityTypeRepository.findRelationWithCoworking(
            coworkingId,
            facilityTypeId,
          );

        if (!relation) {
          this.logger.warn(
            `Оборудование не найдено в коворкинге: coworkingId=${coworkingId}, facilityTypeId=${facilityTypeId}`,
            { userRole },
          );
          throw new NotFoundException('Оборудование не найдено в коворкинге');
        }

        await this.facilityTypeRepository.deleteFacilityFromCoworking(
          relation.id,
        );
        this.logger.info(
          `Оборудование успешно удалено из коворкинга ID: ${coworkingId}`,
          { userRole },
        );
        return { message: 'Оборудование удалено из коворкинга' };
      },
    );
  }
}
