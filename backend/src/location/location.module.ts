import { Module } from '@nestjs/common';
import { LocationService } from './location.service';
import { LocationController } from './location.controller';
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
