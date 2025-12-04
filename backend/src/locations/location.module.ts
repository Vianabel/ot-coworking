import { Module } from '@nestjs/common';
import { LocationService } from './location.service';
import { LocationController } from './location.controller';
import { PrismaService } from '../prisma.service';
import { LocationRepository } from './location.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { CoworkingModule } from '../coworkings/coworking.module';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  controllers: [LocationController],
  providers: [
    LocationService,
    PrismaService,
    LocationRepository,
    CoworkingRepository,
  ],
  imports: [CoworkingModule, MetricsModule],
})
export class LocationModule {}
