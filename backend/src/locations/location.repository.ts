import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateLocationDto, UpdateLocationDto } from '../dto/location.dto';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class LocationRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(LocationRepository.name);
  }

  async getLocations(skip: number, take: number, search?: string) {
    return this.metricsService.trackDatabaseQuery<{
      locations: any[];
      totalCount: number;
    }>('location', 'find_many_paginated', 'location', async () => {
      const whereClause: any = {};

      if (search && search.trim() !== '') {
        whereClause.OR = [
          { country: { contains: search, mode: 'insensitive' } },
          { city: { contains: search, mode: 'insensitive' } },
          { street: { contains: search, mode: 'insensitive' } },
          { addres: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [locations, totalCount] = await Promise.all([
        this.prisma.location.findMany({
          where: whereClause,
          skip,
          take,
          orderBy: { id: 'desc' },
        }),
        this.prisma.location.count({ where: whereClause }),
      ]);

      return { locations, totalCount };
    });
  }

  async getLocationsForMap(bounds?: string) {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'location',
      'find_many_for_map',
      'coworking',
      async () => {
        const whereClause: any = { status: true };

        if (bounds) {
          const [southWestLat, southWestLng, northEastLat, northEastLng] =
            bounds.split(',').map(Number);

          whereClause.Location = {
            latitude: {
              gte: southWestLat,
              lte: northEastLat,
            },
            longitude: {
              gte: southWestLng,
              lte: northEastLng,
            },
          };
        }

        return this.prisma.coworking.findMany({
          where: whereClause,
          select: {
            id: true,
            name: true,
            Location: {
              select: {
                id: true,
                latitude: true,
                longitude: true,
                addres: true,
                city: true,
              },
            },
          },
        });
      },
    );
  }

  async getCities() {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'location',
      'find_cities',
      'location',
      async () => {
        return this.prisma.location.findMany({
          select: { city: true },
        });
      },
    );
  }

  async getLocationById(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'location',
      'find_by_id',
      'location',
      async () => {
        return this.prisma.location.findUnique({
          where: { id },
        });
      },
    );
  }

  async getFreeLocations() {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'location',
      'find_free_locations',
      'location',
      async () => {
        return this.prisma.location.findMany({
          where: {
            Coworking: null,
          },
        });
      },
    );
  }

  async getLocationByParams(dto: CreateLocationDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'location',
      'find_by_params',
      'location',
      async () => {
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
      },
    );
  }

  async createLocation(locationDto: CreateLocationDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'location',
      'create',
      'location',
      async () => {
        return this.prisma.location.create({
          data: locationDto,
        });
      },
    );
  }

  async updateLocation(id: number, locationDto: UpdateLocationDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'location',
      'update',
      'location',
      async () => {
        return this.prisma.location.update({
          where: { id },
          data: locationDto,
        });
      },
    );
  }

  async deleteLocation(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'location',
      'delete',
      'location',
      async () => {
        return this.prisma.location.delete({
          where: { id },
        });
      },
    );
  }
}
