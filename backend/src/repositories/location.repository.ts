import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';

@Injectable()
export class LocationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getWithPagination(skip: number, take: number) {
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

  async getById(id: number) {
    return this.prisma.location.findUnique({
      where: { id },
    });
  }

  async getFree() {
    return this.prisma.location.findMany({
      where: {
        Coworking: null,
      },
    });
  }

  async findByParams(dto: CreateLocationDto) {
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

  async create(locationDto: CreateLocationDto) {
    return this.prisma.location.create({
      data: locationDto,
    });
  }

  async update(id: number, locationDto: UpdateLocationDto) {
    return this.prisma.location.update({
      where: { id },
      data: locationDto,
    });
  }

  async delete(id: number) {
    return this.prisma.location.delete({
      where: { id },
    });
  }
}
