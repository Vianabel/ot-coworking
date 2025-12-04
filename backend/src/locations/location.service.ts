import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';
import { LocationRepository } from './location.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class LocationService {
  constructor(
    private locationRepository: LocationRepository,
    private coworkingRepository: CoworkingRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(LocationService.name);
  }

  @LogExecution()
  async getLocations(
    page: number = 1,
    limit: number = 8,
    search?: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'location',
      'get_all_paginated',
      userRole,
      async () => {
        this.logger.info('Получение списка адресов', {
          page,
          limit,
          search,
        });
        const skip: number = (page - 1) * limit;
        const take: number = limit;

        const { locations, totalCount } =
          await this.locationRepository.getLocations(skip, take, search);

        this.logger.info('Список адресов получен', {
          total: totalCount,
          page,
          totalPages: Math.ceil(totalCount / limit),
          count: locations.length,
        });

        return {
          data: locations,
          total: totalCount,
          page,
          totalPages: Math.ceil(totalCount / limit),
        };
      },
    );
  }

  @LogExecution()
  async getLocationsForMap(bounds?: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'location',
      'get_for_map',
      userRole,
      async () => {
        this.logger.info('Получение данных для карты', {
          bounds,
        });

        const result = await this.locationRepository.getLocationsForMap(bounds);
        this.logger.debug(`Получено ${result.length} точек для карты`);
        return result;
      },
    );
  }

  @LogExecution()
  async getCities(userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'location',
      'get_cities',
      userRole,
      async () => {
        this.logger.info('Получение списка городов для фильтра');
        const cities = await this.locationRepository.getCities();
        this.logger.debug(`Получено ${cities.length} уникальных городов`);
        return cities;
      },
    );
  }

  @LogExecution()
  async getLocationById(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'location',
      'get_by_id',
      userRole,
      async () => {
        this.logger.info(`Поиск адреса с ID: ${id}`);
        const location = await this.locationRepository.getLocationById(id);

        if (!location) {
          this.logger.warn(`Адрес с ID ${id} не найден`);
          throw new NotFoundException('Адрес не найден');
        }

        this.logger.debug(
          `Найден адрес: ${location.country}, ${location.city}, ${location.street}`,
        );
        return location;
      },
    );
  }

  @LogExecution()
  async getFreeLocations(coworkingId: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'location',
      'get_free_locations',
      userRole,
      async () => {
        this.logger.info(
          `Получение свободных адресов для коворкинга ${coworkingId}`,
        );
        const freeLocations = await this.locationRepository.getFreeLocations();

        const currentCoworking =
          await this.coworkingRepository.getCoworkingByIdWithLocation(
            coworkingId,
          );

        if (!currentCoworking) {
          this.logger.warn(`Коворкинг с ID ${coworkingId} не найден`);
          throw new NotFoundException('Коворкинг не найден');
        }

        const currentLocation = currentCoworking.Location;

        const isCurrentLocationFree = freeLocations.some(
          (loc) => loc.id === currentLocation.id,
        );

        this.logger.debug(
          `Текущий адрес коворкинга ${coworkingId}: ${currentLocation.city}, ${currentLocation.street}`,
        );
        this.logger.debug(`Текущий адрес свободен: ${isCurrentLocationFree}`);

        if (isCurrentLocationFree) {
          this.logger.info(
            `Возвращаем ${freeLocations.length} свободных адресов`,
          );
          return freeLocations;
        }

        const result = [...freeLocations, currentLocation];
        this.logger.info(
          `Возвращаем ${result.length} адресов (включая текущий)`,
        );
        return result;
      },
    );
  }

  @LogExecution()
  async getFreeLocationsForNew(userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'location',
      'get_free_locations_for_new',
      userRole,
      async () => {
        this.logger.info('Получение свободных адресов для нового коворкинга');
        const freeLocations = await this.locationRepository.getFreeLocations();
        this.logger.info(`Найдено ${freeLocations.length} свободных адресов`);
        return freeLocations;
      },
    );
  }

  @LogExecution()
  async createLocation(dto: CreateLocationDto, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'location',
      'create',
      userRole,
      async () => {
        this.logger.info('Создание нового адреса', {
          dto,
        });
        const existingLocation =
          await this.locationRepository.getLocationByParams(dto);

        if (existingLocation) {
          this.logger.warn('Адрес с такими параметрами уже существует', {
            existingId: existingLocation.id,
            dto,
          });
          throw new ConflictException(
            'Адрес с такими параметрами уже существует',
          );
        }
        const result = await this.locationRepository.createLocation(dto);

        this.logger.info(`Адрес успешно создан с ID: ${result.id}`, {
          address: `${result.country}, ${result.city}, ${result.street}`,
        });

        return result;
      },
    );
  }

  @LogExecution()
  async updateLocation(
    id: number,
    dto: UpdateLocationDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'location',
      'update',
      userRole,
      async () => {
        this.logger.info(`Обновление адреса ID: ${id}`, {
          id,
          dto,
        });
        const existingLocation =
          await this.locationRepository.getLocationById(id);

        if (!existingLocation) {
          this.logger.warn(`Адрес с ID ${id} не найден для обновления`);
          throw new NotFoundException('Адрес не найден');
        }

        const duplicateLocation =
          await this.locationRepository.getLocationByParams(dto);

        if (duplicateLocation && duplicateLocation.id !== id) {
          this.logger.warn('Найден дублирующий адрес', {
            duplicateId: duplicateLocation.id,
            dto,
          });
          throw new ConflictException(
            'Адрес с такими параметрами уже существует',
          );
        }

        const result = await this.locationRepository.updateLocation(id, dto);
        this.logger.info(`Адрес ID: ${id} успешно обновлен`, {
          address: `${result.country}, ${result.city}, ${result.street}`,
        });

        return result;
      },
    );
  }

  @LogExecution()
  async deleteLocation(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<{ message: string }>(
      'location',
      'delete',
      userRole,
      async () => {
        this.logger.info(`Удаление адреса ID: ${id}`);
        const existingLocation =
          await this.locationRepository.getLocationById(id);

        if (!existingLocation) {
          this.logger.warn(`Адрес с ID ${id} не найден для удаления`);
          throw new NotFoundException('Адрес не найден');
        }

        await this.locationRepository.deleteLocation(id);

        this.logger.info(`Адрес ID: ${id} успешно удален`, {
          address: `${existingLocation.country}, ${existingLocation.city}, ${existingLocation.street}`,
        });
        return { message: 'Адрес удалён' };
      },
    );
  }
}
