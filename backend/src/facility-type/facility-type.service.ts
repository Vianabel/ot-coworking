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

@Injectable()
export class FacilityTypeService {
  constructor(
    private facilityTypeRepository: FacilityTypeRepository,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FacilityTypeService.name);
  }

  @LogExecution()
  async getFacilityTypes(page: number = 1, limit: number = 12) {
    this.logger.info('Получение списка типов оборудования', {
      page,
      limit,
    });
    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 12;

    const skip = (page - 1) * limit;
    const { facilityTypes, total } =
      await this.facilityTypeRepository.getFacilityTypesWithPagination(
        skip,
        limit,
      );

    this.logger.info('Список типов оборудования получен', {
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });

    return {
      data: facilityTypes,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  @LogExecution()
  async getAllFacilityTypes() {
    this.logger.info('Получение всех типов оборудования без пагинации');
    const result = await this.facilityTypeRepository.getAllFacilityTypes();
    this.logger.debug(`Получено ${result.length} типов оборудования`);
    return result;
  }

  @LogExecution()
  async getFacilityTypeById(id: number) {
    this.logger.info(`Поиск типа оборудования с ID: ${id}`);
    const facilityType =
      await this.facilityTypeRepository.getFacilityTypeById(id);

    if (!facilityType) {
      this.logger.warn(`Тип оборудования с ID ${id} не найден`);
      throw new NotFoundException('Тип оборудования не найден');
    }
    this.logger.debug(`Тип оборудования найден: ID ${id}`);
    return facilityType;
  }

  @LogExecution()
  async createFacilityType(dto: CreateFacilityTypeDto) {
    this.logger.info('Создание нового типа оборудования', {
      dto,
    });
    const facilityCategory = await this.facilityTypeRepository.findUnique(
      dto.facilityCategoryId,
    );

    if (!facilityCategory) {
      this.logger.warn(
        `Категория оборудования с ID ${dto.facilityCategoryId} не найдена`,
      );
      throw new NotFoundException('Категория оборудования не найдена');
    }

    const result = await this.facilityTypeRepository.createFacilityType(
      dto.facilityCategoryId,
    );

    this.logger.info(`Тип оборудования успешно создан с ID: ${result.id}`);
    return result;
  }

  @LogExecution()
  async updateFacilityType(id: number, dto: UpdateFacilityTypeDto) {
    this.logger.info(`Обновление типа оборудования ID: ${id}`, {
      id,
      dto,
    });
    const existingFacilityType =
      await this.facilityTypeRepository.getTypeById(id);

    if (!existingFacilityType) {
      this.logger.warn(`Тип оборудования с ID ${id} не найден для обновления`);
      throw new NotFoundException('Тип оборудования не найден');
    }

    const result = await this.facilityTypeRepository.updateFacilityType(
      id,
      dto.facilityCategoryId,
    );

    this.logger.info(`Тип оборудования ID: ${id} успешно обновлен`);
    return result;
  }

  @LogExecution()
  async deleteFacilityType(id: number) {
    this.logger.info(`Удаление типа оборудования ID: ${id}`);
    const existingFacilityType =
      await this.facilityTypeRepository.getTypeById(id);

    if (!existingFacilityType) {
      this.logger.warn(`Тип оборудования с ID ${id} не найден для удаления`);
      throw new NotFoundException('Тип оборудования не найден');
    }

    await this.facilityTypeRepository.deleteFacilityType(id);

    this.logger.info(`Тип оборудования ID: ${id} успешно удален`);
    return { message: 'Тип оборудования удалён' };
  }

  @LogExecution()
  async addFacilityToCoworking(dto: AddFacilityToCoworkingDto) {
    this.logger.info('Добавление оборудования к коворкингу', {
      dto,
    });
    const result =
      await this.facilityTypeRepository.addFacilityToCoworking(dto);
    this.logger.info(
      `Оборудование добавлено к коворкингу ID: ${dto.coworkingId}`,
    );
    return result;
  }

  @LogExecution()
  async updateFacilityQuantity(dto: UpdateFacilityQuantityDto) {
    this.logger.info('Обновление количества оборудования', {
      dto,
    });
    const result =
      await this.facilityTypeRepository.updateFacilityQuantity(dto);
    this.logger.info(
      `Количество оборудования обновлено для коворкинга ID: ${dto.coworkingId}`,
    );
    return result;
  }

  @LogExecution()
  async getFacilityTypesByCoworkingId(coworkingId: number) {
    this.logger.info(
      `Получение оборудования для коворкинга ID: ${coworkingId}`,
    );
    const result =
      await this.facilityTypeRepository.getByCoworkingId(coworkingId);
    this.logger.debug(
      `Найдено ${result.length} типов оборудования для коворкинга ${coworkingId}`,
    );
    return result;
  }

  @LogExecution()
  async deleteFacilityFromCoworking(
    coworkingId: number,
    facilityTypeId: number,
  ) {
    this.logger.info('Удаление оборудования из коворкинга', {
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
      );
      throw new NotFoundException('Оборудование не найдено в коворкинге');
    }

    await this.facilityTypeRepository.deleteFacilityFromCoworking(relation.id);
    this.logger.info(
      `Оборудование успешно удалено из коворкинга ID: ${coworkingId}`,
    );
    return { message: 'Оборудование удалено из коворкинга' };
  }
}
