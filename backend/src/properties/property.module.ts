import { Module } from '@nestjs/common';
import { PropertyService } from './property.service';
import { PropertyController } from './property.controller';
import { PrismaService } from '../prisma.service';
import { PropertyRepository } from './property.repository';
import { FacilityTypeRepository } from '../facility-type/facility-type.repository';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  controllers: [PropertyController],
  providers: [
    PropertyService,
    PrismaService,
    PropertyRepository,
    FacilityTypeRepository,
  ],
  imports: [MetricsModule],
})
export class PropertyModule {}
