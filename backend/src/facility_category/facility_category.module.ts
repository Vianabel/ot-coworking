import { Module } from '@nestjs/common';
import { FacilityCategoryService } from './facility_category.service';
import { FacilityCategoryController } from './facility_category.controller';
import { PrismaService } from '../prisma.service';
import { FacilityCategoryRepository } from './facility_category.repository';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  controllers: [FacilityCategoryController],
  providers: [
    FacilityCategoryService,
    PrismaService,
    FacilityCategoryRepository,
  ],
  imports: [MetricsModule],
})
export class FacilityCategoryModule {}
