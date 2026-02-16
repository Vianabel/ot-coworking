import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { Prisma } from '@prisma/client';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class CoworkingRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(CoworkingRepository.name);
  }

  async coworkingExists(coworkingId: number): Promise<boolean> {
    return this.metricsService.trackDatabaseQuery<boolean>(
      'coworking',
      'exists',
      'coworking',
      async () => {
        this.logger.debug(
          `Проверка существования коворкинга ID: ${coworkingId}`,
        );
        const result = await this.prisma.coworking.findUnique({
          where: { id: coworkingId },
          select: { id: true },
        });
        return result !== null;
      },
    );
  }

  async getCoworkingByIdWithPicture(coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'get_with_picture',
      'coworking',
      async () => {
        this.logger.debug(
          `Получение коворкинга с картинками ID: ${coworkingId}`,
        );
        return this.prisma.coworking.findUnique({
          where: { id: coworkingId },
          include: {
            Pictures: true,
          },
        });
      },
    );
  }

  async getCoworkingByIdWithPicturesAndFacilities(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'get_with_details',
      'coworking',
      async () => {
        this.logger.debug(`Получение коворкинга с деталями ID: ${id}`);
        return this.prisma.coworking.findUnique({
          where: { id: id },
          include: {
            Pictures: true,
            Facilities: {
              include: {
                FacilityType: {
                  include: {
                    FacilityCategory: true,
                    Properties: true,
                  },
                },
              },
            },
          },
        });
      },
    );
  }

  async getCoworkingByIdWithLocation(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'get_with_location',
      'coworking',
      async () => {
        this.logger.debug(`Получение коворкинга с локацией ID: ${id}`);
        return this.prisma.coworking.findUnique({
          where: { id: id },
          include: { Location: true },
        });
      },
    );
  }

  async createCoworking(roleId: string, dto: CreateCoworkingDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'create',
      'coworking',
      async () => {
        this.logger.debug(`Создание коворкинга для пользователя: ${roleId}`);
        return this.prisma.coworking.create({
          data: {
            name: dto.name,
            capacity: dto.capacity,
            openingTime: new Date(dto.openingTime),
            closingTime: new Date(dto.closingTime),
            description: dto.description,
            dateWhenOpen: new Date(dto.dateWhenOpen),
            status: dto.status,
            locationId: dto.locationId,
            categoryId: dto.categoryId,
            userId: roleId,
            price: dto.price,
          },
        });
      },
    );
  }

  async updateCoworking(id: number, dto: UpdateCoworkingDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'update',
      'coworking',
      async () => {
        this.logger.debug(`Обновление коворкинга ID: ${id}`);
        return this.prisma.coworking.update({
          where: { id },
          data: {
            name: dto.name,
            capacity: dto.capacity,
            openingTime: new Date(dto.openingTime),
            closingTime: new Date(dto.closingTime),
            description: dto.description,
            dateWhenOpen: new Date(dto.dateWhenOpen),
            status: dto.status,
            locationId: dto.locationId,
            categoryId: dto.categoryId,
            price: dto.price,
          },
        });
      },
    );
  }

  async deleteCoworking(id: number) {
    return this.metricsService.trackDatabaseQuery<void>(
      'coworking',
      'delete',
      'coworking',
      async () => {
        this.logger.debug(`Удаление коворкинга ID: ${id}`);
        await this.prisma.coworking.delete({
          where: { id: id },
        });
      },
    );
  }

  async findFilteredCoworking(
    where: Prisma.CoworkingWhereInput,
    skip: number,
    take: number,
    orderBy: any,
    include: any,
  ) {
    return this.metricsService.trackDatabaseQuery<{
      data: any[];
      total: number;
    }>('coworking', 'find_filtered', 'coworking', async () => {
      this.logger.debug(
        `Поиск коворкингов с фильтрами, skip: ${skip}, take: ${take}`,
      );
      const [data, total] = await Promise.all([
        this.prisma.coworking.findMany({ where, skip, take, orderBy, include }),
        this.prisma.coworking.count({ where }),
      ]);
      return { data, total };
    });
  }

  async getCoworkingByIdWithFacilities(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'get_with_facilities',
      'coworking',
      async () => {
        this.logger.debug(`Получение коворкинга с удобствами ID: ${id}`);
        return this.prisma.coworking.findUnique({
          where: { id: id },
          include: {
            Facilities: true,
          },
        });
      },
    );
  }

  async copyFacilities(facilities: any[]) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'copy_facilities',
      'facility_to_coworking',
      async () => {
        this.logger.debug(`Копирование ${facilities.length} удобств`);
        return this.prisma.facilityToCoworking.createMany({
          data: facilities,
        });
      },
    );
  }

  async getCoworkingByIdTime(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'coworking',
      'get_time',
      'coworking',
      async () => {
        this.logger.debug(`Получение времени работы коворкинга ID: ${id}`);
        return this.prisma.coworking.findUnique({
          where: { id: id },
          select: { openingTime: true, closingTime: true },
        });
      },
    );
  }

  async getNearbyCoworkingIds(
    lat: number,
    lng: number,
    radiusKm: number,
  ): Promise<number[]> {
    const result = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT c.id
      FROM "Coworking" c
             JOIN "Location" l ON c."locationId" = l.id
      WHERE (6371 * acos(
        cos(radians(${lat}))
          * cos(radians(l.latitude))
          * cos(radians(l.longitude) - radians(${lng}))
          + sin(radians(${lat}))
          * sin(radians(l.latitude))
                    )) <= ${radiusKm}
    `;
    return result.map((r) => r.id);
  }
}
