import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';

@Injectable()
export class LocationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getLocationsWithPagination(skip: number, take: number) {
    const [locations, totalCount] = await Promise.all([
      this.prisma.location.findMany({
        skip,
        take,
      }),
      this.prisma.location.count(),
    ]);

    return { locations, totalCount };
  }

  async getAll() {
    return this.prisma.location.findMany();
  }

  async getLocationById(id: number) {
    return this.prisma.location.findUnique({
      where: { id },
    });
  }

  async getFreeLocations() {
    return this.prisma.location.findMany({
      where: {
        Coworking: null,
      },
    });
  }

  async getLocationByParams(dto: CreateLocationDto) {
    return this.prisma.location.findFirst({
      where: {
        AND: [
          { country: dto.country },
          { city: dto.city },
          { street: dto.street },
          { latitude: dto.latitude },
          { longitude: dto.longitude },
        ],
      },
    });
  }

  async createLocation(locationDto: CreateLocationDto) {
    return this.prisma.location.create({
      data: locationDto,
    });
  }

  async updateLocation(id: number, locationDto: UpdateLocationDto) {
    return this.prisma.location.update({
      where: { id },
      data: locationDto,
    });
  }

  async deleteLocation(id: number) {
    return this.prisma.location.delete({
      where: { id },
    });
  }
}
