import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { Prisma } from '@prisma/client';
import { CoworkingRepository } from './coworking.repository';
import { LocationRepository } from '../locations/location.repository';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';

@Injectable()
export class CoworkingService {
  constructor(
    private readonly coworkingRepository: CoworkingRepository,
    private readonly locationRepository: LocationRepository,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(CoworkingService.name);
  }

  @LogExecution()
  async getFilteredCoworkings(
    filters: {
      capacity?: number;
      minPrice?: number;
      maxPrice?: number;
      city?: string;
      categoryId?: number;
      facilityTypeIds?: number[];
      status?: boolean;
      sort?: string;
      takeImages?: number;
    },
    page = 1,
    limit = 12,
  ) {
    this.logger.info('Поиск коворкингов с фильтрами', {
      filters,
      page,
      limit,
    });

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 12;

    const skip = (page - 1) * limit;
    const take = limit;

    const where: Prisma.CoworkingWhereInput = {};

    if (filters.capacity && filters.capacity > 0) {
      where.capacity = { gte: filters.capacity };
    }

    if (filters.city) {
      where.Location = {
        city: {
          equals: filters.city,
          mode: 'insensitive',
        },
      };
    }

    if (filters.categoryId && filters.categoryId > 0) {
      where.categoryId = filters.categoryId;
    }

    if (filters.minPrice != null || filters.maxPrice != null) {
      where.price = {
        ...(filters.minPrice != null && { gte: filters.minPrice }),
        ...(filters.maxPrice != null && { lte: filters.maxPrice }),
      };
    }

    if (filters.facilityTypeIds?.length) {
      where.AND = filters.facilityTypeIds.map((ftId) => ({
        Facilities: { some: { facilityTypeId: ftId } },
      }));
    }

    if (filters.status !== undefined) {
      where.status = filters.status;
    }

    let orderBy: any = {};
    switch (filters.sort) {
      case 'rating_desc':
        orderBy = { avgRating: 'desc' };
        break;
      case 'capacity_desc':
        orderBy = { capacity: 'desc' };
        break;
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      default:
        orderBy = {};
    }

    const include: any = {
      Pictures: filters.takeImages ? { take: filters.takeImages } : true,
    };

    const { data, total } =
      await this.coworkingRepository.findFilteredCoworking(
        where,
        skip,
        take,
        orderBy,
        include,
      );

    this.logger.info('Поиск коворкингов завершен', {
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  @LogExecution()
  async getCoworkingById(id: number) {
    this.logger.info(`Поиск коворкинга с ID: ${id}`);
    const coworking =
      await this.coworkingRepository.getCoworkingByIdWithPicturesAndFacilities(
        id,
      );

    if (!coworking) {
      this.logger.warn(`Коворкинг с ID ${id} не найден`);
      throw new NotFoundException('Коворкинг не найден');
    }

    this.logger.debug(`Коворкинг найден: ${coworking.name}`);
    return coworking;
  }

  @LogExecution()
  async createCoworking(roleId: string, dto: CreateCoworkingDto) {
    this.logger.info('Создание нового коворкинга', {
      roleId,
      dto,
    });
    const result = await this.coworkingRepository.createCoworking(roleId, dto);
    this.logger.info(`Коворкинг успешно создан с ID: ${result.id}`);
    return result;
  }

  @LogExecution()
  async copyCoworking(id: number, locationId: number) {
    this.logger.info(`Копирование коворкинга ID: ${id}`, {
      originalId: id,
      locationId,
    });

    const originalCoworking =
      await this.coworkingRepository.getCoworkingByIdWithFacilities(id);

    if (!originalCoworking) {
      this.logger.warn(`Коворкинг с ID ${id} не найден для копирования`);
      throw new NotFoundException('Коворкинг не найден');
    }

    const freeLocations = await this.locationRepository.getFreeLocations();
    const isLocationFree = freeLocations.some((loc) => loc.id === locationId);
    if (!isLocationFree) {
      this.logger.warn(`Локация с ID ${locationId} занята`);
      throw new ConflictException('Выбранный адрес занят');
    }

    const copyData = {
      name: `${originalCoworking.name} (копия)`,
      capacity: originalCoworking.capacity,
      openingTime: originalCoworking.openingTime,
      closingTime: originalCoworking.closingTime,
      description: originalCoworking.description,
      dateWhenOpen: originalCoworking.dateWhenOpen,
      status: originalCoworking.status,
      price: originalCoworking.price,
      categoryId: originalCoworking.categoryId,
      userId: originalCoworking.userId,
      locationId: locationId,
    };

    const copiedCoworking = await this.coworkingRepository.createCoworking(
      originalCoworking.userId,
      copyData,
    );

    if (
      originalCoworking.Facilities &&
      originalCoworking.Facilities.length > 0
    ) {
      this.logger.debug(
        `Копирование ${originalCoworking.Facilities.length} удобств`,
      );
      const facilityCopies = originalCoworking.Facilities.map((facility) => ({
        coworkingId: copiedCoworking.id,
        facilityTypeId: facility.facilityTypeId,
        quantity: facility.quantity,
      }));

      await this.coworkingRepository.copyFacilities(facilityCopies);
    }

    this.logger.info(
      `Коворкинг успешно скопирован, новый ID: ${copiedCoworking.id}`,
    );

    return this.coworkingRepository.getCoworkingByIdWithPicture(
      copiedCoworking.id,
    );
  }

  @LogExecution()
  async updateCoworking(id: number, dto: UpdateCoworkingDto) {
    this.logger.info(`Обновление коворкинга ID: ${id}`, {
      id,
      dto,
    });

    const existingCoworking =
      await this.coworkingRepository.coworkingExists(id);

    if (!existingCoworking) {
      this.logger.warn(`Коворкинг с ID ${id} не найден для обновления`);
      throw new NotFoundException('Коворкинг не найден');
    }

    const result = await this.coworkingRepository.updateCoworking(id, dto);
    this.logger.info(`Коворкинг ID: ${id} успешно обновлен`);
    return result;
  }

  @LogExecution()
  async deleteCoworking(id: number) {
    this.logger.info(`Удаление коворкинга ID: ${id}`);
    const existingCoworking =
      await this.coworkingRepository.coworkingExists(id);

    if (!existingCoworking) {
      this.logger.warn(`Коворкинг с ID ${id} не найден для удаления`);
      throw new NotFoundException('Коворкинг не найден');
    }

    await this.coworkingRepository.deleteCoworking(id);
    this.logger.info(`Коворкинг ID: ${id} успешно удален`);
    return { message: 'Coworking successfully deleted' };
  }
}
