import { Module } from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import { CoworkingController } from './coworking.controller';
import { PrismaService } from '../prisma.service';
import { CoworkingRepository } from './coworking.repository';
import { LocationRepository } from '../locations/location.repository';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  controllers: [CoworkingController],
  providers: [
    CoworkingService,
    PrismaService,
    CoworkingRepository,
    LocationRepository,
  ],
  imports: [MetricsModule],
  exports: [CoworkingRepository],
})
export class CoworkingModule {}
