import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  AddFacilityToCoworkingDto,
  UpdateFacilityQuantityDto,
} from '../dto/facility-type.dto';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class FacilityTypeRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FacilityTypeRepository.name);
  }

  async getFacilityTypesWithPagination(
    skip: number,
    take: number,
    categoryId?: number,
  ) {
    return this.metricsService.trackDatabaseQuery<{
      facilityTypes: any[];
      total: number;
    }>('facility_type', 'find_many_paginated', 'facility_type', async () => {
      this.logger.debug(
        `Получение типов оборудования с пагинацией, skip: ${skip}, take: ${take}, categoryId: ${categoryId}`,
      );

      const where = categoryId ? { facilityCategoryId: categoryId } : {};

      const [facilityTypes, total] = await Promise.all([
        this.prisma.facilityType.findMany({
          skip,
          take,
          where,
          include: {
            FacilityCategory: true,
            Properties: true,
          },
        }),
        this.prisma.facilityType.count({ where }),
      ]);

      return { facilityTypes, total };
    });
  }

  async getAllFacilityTypes() {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'facility_type',
      'find_many_all',
      'facility_type',
      async () => {
        this.logger.debug('Получение всех типов оборудования без пагинации');
        return this.prisma.facilityType.findMany({
          include: {
            FacilityCategory: true,
            Properties: true,
          },
        });
      },
    );
  }

  async getFacilityTypeById(id: number) {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'facility_type',
      'find_by_id',
      'facility_type',
      async () => {
        this.logger.debug(`Получение типа оборудования по ID: ${id}`);
        return this.prisma.facilityType.findMany({
          where: { id: id },
          include: {
            FacilityCategory: true,
            Properties: true,
          },
        });
      },
    );
  }

  async getTypeById(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'find_unique_type',
      'facility_type',
      async () => {
        this.logger.debug(`Поиск типа оборудования по ID: ${id}`);
        return this.prisma.facilityType.findUnique({
          where: { id: id },
        });
      },
    );
  }

  async findUnique(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'find_unique_category',
      'facility_category',
      async () => {
        this.logger.debug(`Поиск категории оборудования по ID: ${id}`);
        return this.prisma.facilityCategory.findUnique({
          where: { id: id },
        });
      },
    );
  }

  async createFacilityType(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'create',
      'facility_type',
      async () => {
        this.logger.debug(`Создание типа оборудования с категорией ID: ${id}`);
        return this.prisma.facilityType.create({
          data: {
            facilityCategoryId: id,
          },
        });
      },
    );
  }

  async updateFacilityType(id: number, facilityCategoryId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'update',
      'facility_type',
      async () => {
        this.logger.debug(
          `Обновление типа оборудования ID: ${id}, новая категория: ${facilityCategoryId}`,
        );
        return this.prisma.facilityType.update({
          where: { id: id },
          data: {
            facilityCategoryId: facilityCategoryId,
          },
        });
      },
    );
  }

  async addFacilityToCoworking(dto: AddFacilityToCoworkingDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'add_to_coworking',
      'facility_to_coworking',
      async () => {
        this.logger.debug(
          `Добавление оборудования к коворкингу: coworkingId=${dto.coworkingId}, facilityTypeId=${dto.facilityTypeId}, quantity=${dto.quantity}`,
        );
        return this.prisma.facilityToCoworking.upsert({
          where: {
            coworkingId_facilityTypeId: {
              coworkingId: dto.coworkingId,
              facilityTypeId: dto.facilityTypeId,
            },
          },
          update: {
            quantity: { increment: dto.quantity },
          },
          create: {
            coworkingId: dto.coworkingId,
            facilityTypeId: dto.facilityTypeId,
            quantity: dto.quantity,
          },
        });
      },
    );
  }

  async updateFacilityQuantity(dto: UpdateFacilityQuantityDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'update_quantity',
      'facility_to_coworking',
      async () => {
        this.logger.debug(
          `Обновление количества оборудования: coworkingId=${dto.coworkingId}, facilityTypeId=${dto.facilityTypeId}, newQuantity=${dto.newQuantity}`,
        );

        if (dto.newQuantity === 0) {
          this.logger.debug(
            `Удаление связи, так как количество равно 0: coworkingId=${dto.coworkingId}, facilityTypeId=${dto.facilityTypeId}`,
          );
          return this.prisma.facilityToCoworking.delete({
            where: {
              coworkingId_facilityTypeId: {
                coworkingId: dto.coworkingId,
                facilityTypeId: dto.facilityTypeId,
              },
            },
          });
        }

        return this.prisma.facilityToCoworking.update({
          where: {
            coworkingId_facilityTypeId: {
              coworkingId: dto.coworkingId,
              facilityTypeId: dto.facilityTypeId,
            },
          },
          data: { quantity: dto.newQuantity },
        });
      },
    );
  }

  async getByCoworkingId(coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'facility_type',
      'find_by_coworking_id',
      'facility_to_coworking',
      async () => {
        this.logger.debug(
          `Получение оборудования для коворкинга ID: ${coworkingId}`,
        );
        return this.prisma.facilityToCoworking.findMany({
          where: { coworkingId },
          include: {
            FacilityType: {
              include: {
                FacilityCategory: true,
                Properties: true,
              },
            },
          },
        });
      },
    );
  }

  async deleteFacilityType(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'delete',
      'facility_type',
      async () => {
        this.logger.debug(`Удаление типа оборудования ID: ${id}`);
        return this.prisma.facilityType.delete({
          where: { id: id },
        });
      },
    );
  }

  async findRelationWithCoworking(coworkingId: number, facilityTypeId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'find_relation',
      'facility_to_coworking',
      async () => {
        this.logger.debug(
          `Поиск связи оборудования с коворкингом: coworkingId=${coworkingId}, facilityTypeId=${facilityTypeId}`,
        );
        return this.prisma.facilityToCoworking.findUnique({
          where: {
            coworkingId_facilityTypeId: { coworkingId, facilityTypeId },
          },
        });
      },
    );
  }

  async deleteFacilityFromCoworking(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_type',
      'delete_from_coworking',
      'facility_to_coworking',
      async () => {
        this.logger.debug(`Удаление связи оборудования ID: ${id}`);
        return this.prisma.facilityToCoworking.delete({
          where: { id: id },
        });
      },
    );
  }
}
