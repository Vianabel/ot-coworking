import { Module } from '@nestjs/common';
import { LocationService } from '../services/location.service';
import { LocationController } from '../controllers/location.controller';
import { PrismaService } from '../prisma.service';
import { LocationRepository } from '../repositories/location.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Module({
  controllers: [LocationController],
  providers: [
    LocationService,
    PrismaService,
    LocationRepository,
    CoworkingRepository,
  ],
})
export class LocationModule {}
