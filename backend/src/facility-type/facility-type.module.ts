import { Module } from '@nestjs/common';
import { FacilityTypeService } from './facility-type.service';
import { FacilityTypeController } from './facility-type.controller';
import { PrismaService } from '../prisma.service';
import { FacilityTypeRepository } from './facility-type.repository';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  controllers: [FacilityTypeController],
  providers: [FacilityTypeService, PrismaService, FacilityTypeRepository],
  imports: [MetricsModule],
})
export class FacilityTypeModule {}
