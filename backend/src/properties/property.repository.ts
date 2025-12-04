import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePropertyDto, UpdatePropertyDto } from '../dto/property.dto';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class PropertyRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PropertyRepository.name);
  }

  async getPropertiesByFacilityType(facilityTypeId: number) {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'property',
      'find_many_by_facility_type',
      'property',
      async () => {
        return this.prisma.property.findMany({
          where: { facilityTypeId },
        });
      },
    );
  }

  async getPropertyById(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'property',
      'find_by_id',
      'property',
      async () => {
        return this.prisma.property.findUnique({
          where: { id: id },
        });
      },
    );
  }

  async createProperty(dto: CreatePropertyDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'property',
      'create',
      'property',
      async () => {
        return this.prisma.property.create({
          data: {
            name: dto.name,
            value: dto.value,
            facilityTypeId: dto.facilityTypeId,
          },
        });
      },
    );
  }

  async updateProperty(id: number, dto: UpdatePropertyDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'property',
      'update',
      'property',
      async () => {
        return this.prisma.property.update({
          where: { id },
          data: {
            name: dto.name,
            value: dto.value,
          },
        });
      },
    );
  }

  async deleteProperty(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'property',
      'delete',
      'property',
      async () => {
        return this.prisma.property.delete({
          where: { id },
        });
      },
    );
  }
}
