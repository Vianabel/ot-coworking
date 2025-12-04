import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class FacilityCategoryRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(FacilityCategoryRepository.name);
  }

  async getFacilityCategories() {
    return this.metricsService.trackDatabaseQuery<any[]>(
      'facility_category',
      'find_many',
      'facility_category',
      async () => {
        return this.prisma.facilityCategory.findMany();
      },
    );
  }

  async getFacilityCategoryById(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_category',
      'find_unique_by_id',
      'facility_category',
      async () => {
        return this.prisma.facilityCategory.findUnique({
          where: { id: id },
        });
      },
    );
  }

  async getFacilityCategoryByName(name: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_category',
      'find_unique_by_name',
      'facility_category',
      async () => {
        return this.prisma.facilityCategory.findUnique({
          where: { name: name },
        });
      },
    );
  }

  async createFacilityCategory(name: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_category',
      'create',
      'facility_category',
      async () => {
        return this.prisma.facilityCategory.create({
          data: { name: name },
        });
      },
    );
  }

  async updateFacilityCategory(id: number, name: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_category',
      'update',
      'facility_category',
      async () => {
        return this.prisma.facilityCategory.update({
          where: { id: id },
          data: {
            name: name,
          },
        });
      },
    );
  }

  async deleteFacilityCategory(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'facility_category',
      'delete',
      'facility_category',
      async () => {
        return this.prisma.facilityCategory.delete({
          where: { id: id },
        });
      },
    );
  }
}
