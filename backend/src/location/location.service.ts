import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';
import { LocationRepository } from '../repositories/location.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Injectable()
export class LocationService {
  constructor(
    private readonly prisma: PrismaService,
    private locationRepository: LocationRepository,
    private coworkingRepository: CoworkingRepository,
  ) {}

  async getAllLocations(page: number = 1, limit: number = 8) {
    const skip = (page - 1) * limit;
    const take = limit;

    const { locations, totalCount } =
      await this.locationRepository.getWithPagination(skip, take);

    return {
      data: locations,
      total: totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  async getAllLocationsWithoutPagination() {
    return this.locationRepository.getAll();
  }

  async getLocationById(id: number) {
    const location = await this.locationRepository.getById(id);

    if (!location) {
      throw new BadRequestException('Адрес не найден');
    }

    return location;
  }

  async getFreeLocations(coworkingId: number) {
    const freeLocations = await this.locationRepository.getFree();

    const currentCoworking =
      await this.coworkingRepository.getByIdWithLocation(coworkingId);

    if (!currentCoworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const currentLocation = currentCoworking.Location;

    const isCurrentLocationFree = freeLocations.some(
      (loc) => loc.id === currentLocation.id,
    );
    if (isCurrentLocationFree) {
      return freeLocations;
    }

    return [...freeLocations, currentLocation];
  }

  async getFreeLocationsForNew() {
    return this.locationRepository.getFree();
  }

  async addLocation(dto: CreateLocationDto) {
    const existingLocation = await this.locationRepository.findByParams(dto);

    if (existingLocation) {
      throw new BadRequestException(
        'Адрес с такими параметрами уже существует',
      );
    }

    return this.locationRepository.create(dto);
  }

  async updateLocation(id: number, dto: UpdateLocationDto) {
    const existingLocation = await this.locationRepository.getById(id);

    if (!existingLocation) {
      throw new BadRequestException('Адрес не найден');
    }

    const duplicateLocation = await this.locationRepository.findByParams(dto);

    if (duplicateLocation && duplicateLocation.id !== id) {
      throw new BadRequestException(
        'Адрес с такими параметрами уже существует',
      );
    }

    return await this.locationRepository.update(id, dto);
  }

  async deleteLocation(id: number) {
    const existingLocation = await this.locationRepository.getById(id);

    if (!existingLocation) {
      throw new BadRequestException('Адрес не найден');
    }

    await this.locationRepository.delete(id);

    return { message: 'Адрес удалён' };
  }
}
