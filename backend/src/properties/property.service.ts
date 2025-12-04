import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePropertyDto, UpdatePropertyDto } from '../dto/property.dto';
import { PropertyRepository } from './property.repository';
import { FacilityTypeRepository } from '../facility-type/facility-type.repository';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class PropertyService {
  constructor(
    private propertyRepository: PropertyRepository,
    private facilityTypeRepository: FacilityTypeRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(PropertyService.name);
  }

  @LogExecution()
  async getPropertiesByFacilityType(
    facilityTypeId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'property',
      'get_by_facility_type',
      userRole,
      async () => {
        this.logger.info(
          `Получение свойств для типа оборудования ID: ${facilityTypeId}`,
        );
        const properties =
          await this.propertyRepository.getPropertiesByFacilityType(
            facilityTypeId,
          );

        if (!properties) {
          this.logger.warn(
            `Не найдено свойств для типа оборудования ${facilityTypeId}`,
          );
          throw new NotFoundException(
            'Не найдено свойств для указанного типа оборудования',
          );
        }

        if (properties.length === 0) {
          this.logger.debug(
            `Тип оборудования ${facilityTypeId} не имеет свойств`,
          );
          return {};
        }

        this.logger.info(
          `Найдено ${properties.length} свойств для типа оборудования ${facilityTypeId}`,
        );
        return properties;
      },
    );
  }

  @LogExecution()
  async getPropertyById(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'property',
      'get_by_id',
      userRole,
      async () => {
        this.logger.info(`Поиск свойства с ID: ${id}`);
        const property = await this.propertyRepository.getPropertyById(id);
        if (!property) {
          this.logger.warn(`Свойство с ID ${id} не найдено`);
          throw new NotFoundException(`Свойство с ID ${id} не найдено`);
        }
        this.logger.debug(
          `Найдено свойство: ID ${id}, тип оборудования: ${property.facilityTypeId}`,
        );
        return property;
      },
    );
  }

  @LogExecution()
  async createProperty(dto: CreatePropertyDto, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'property',
      'create',
      userRole,
      async () => {
        this.logger.info('Создание нового свойства', {
          dto,
        });
        const facilityType = await this.facilityTypeRepository.getTypeById(
          dto.facilityTypeId,
        );

        if (!facilityType) {
          this.logger.warn(
            `Тип оборудования с ID ${dto.facilityTypeId} не найден`,
          );
          throw new NotFoundException('Тип оборудования не найден');
        }

        const result = await this.propertyRepository.createProperty(dto);
        this.logger.info(`Свойство успешно создано с ID: ${result.id}`, {
          propertyId: result.id,
          facilityTypeId: dto.facilityTypeId,
        });
        return result;
      },
    );
  }

  @LogExecution()
  async updateProperty(
    id: number,
    dto: UpdatePropertyDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'property',
      'update',
      userRole,
      async () => {
        this.logger.info(`Обновление свойства ID: ${id}`, {
          id,
          dto,
        });
        const existingProperty =
          await this.propertyRepository.getPropertyById(id);

        if (!existingProperty) {
          this.logger.warn(`Свойство с ID ${id} не найдено для обновления`);
          throw new NotFoundException('Свойство не найдено');
        }

        this.logger.info(`Свойство ID: ${id} успешно обновлено`, {
          propertyId: id,
        });
        return await this.propertyRepository.updateProperty(id, dto);
      },
    );
  }

  @LogExecution()
  async deleteProperty(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<{ message: string }>(
      'property',
      'delete',
      userRole,
      async () => {
        this.logger.info(`Удаление свойства ID: ${id}`);
        const existingProperty =
          await this.propertyRepository.getPropertyById(id);

        if (!existingProperty) {
          this.logger.warn(`Свойство с ID ${id} не найдено для удаления`);
          throw new NotFoundException('Свойство не найдено');
        }

        await this.propertyRepository.deleteProperty(id);

        this.logger.info(`Свойство ID: ${id} успешно удалено`, {
          propertyId: id,
          facilityTypeId: existingProperty.facilityTypeId,
        });
        return { message: 'Свойство удалено' };
      },
    );
  }
}
