import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';
import { LocationRepository } from '../repositories/location.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Injectable()
export class LocationService {
  constructor(
    private locationRepository: LocationRepository,
    private coworkingRepository: CoworkingRepository,
  ) {}

  async getLocationsWithPagination(
    page: number = 1,
    limit: number = 8,
    search?: string,
  ) {
    const skip: number = (page - 1) * limit;
    const take: number = limit;

    const { locations, totalCount } =
      await this.locationRepository.getLocationsWithPagination(
        skip,
        take,
        search,
      );

    return {
      data: locations,
      total: totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  async getLocationsForMap(bounds?: string) {
    return this.locationRepository.getLocationsForMap(bounds);
  }

  async getCities() {
    return this.locationRepository.getCities();
  }

  async getLocationById(id: number) {
    const location = await this.locationRepository.getLocationById(id);

    if (!location) {
      throw new NotFoundException('Адрес не найден');
    }

    return location;
  }

  async getFreeLocations(coworkingId: number) {
    const freeLocations = await this.locationRepository.getFreeLocations();

    const currentCoworking =
      await this.coworkingRepository.getCoworkingByIdWithLocation(coworkingId);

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
    return this.locationRepository.getFreeLocations();
  }

  async createLocation(dto: CreateLocationDto) {
    const existingLocation =
      await this.locationRepository.getLocationByParams(dto);

    if (existingLocation) {
      throw new ConflictException('Адрес с такими параметрами уже существует');
    }

    return this.locationRepository.createLocation(dto);
  }

  async updateLocation(id: number, dto: UpdateLocationDto) {
    const existingLocation = await this.locationRepository.getLocationById(id);

    if (!existingLocation) {
      throw new NotFoundException('Адрес не найден');
    }

    const duplicateLocation =
      await this.locationRepository.getLocationByParams(dto);

    if (duplicateLocation && duplicateLocation.id !== id) {
      throw new ConflictException('Адрес с такими параметрами уже существует');
    }

    return await this.locationRepository.updateLocation(id, dto);
  }

  async deleteLocation(id: number) {
    const existingLocation = await this.locationRepository.getLocationById(id);

    if (!existingLocation) {
      throw new NotFoundException('Адрес не найден');
    }

    await this.locationRepository.deleteLocation(id);

    return { message: 'Адрес удалён' };
  }
}
