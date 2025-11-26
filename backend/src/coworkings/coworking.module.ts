import { Module } from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import { CoworkingController } from './coworking.controller';
import { PrismaService } from '../prisma.service';
import { CoworkingRepository } from './coworking.repository';
import { LocationRepository } from '../locations/location.repository';

@Module({
  controllers: [CoworkingController],
  providers: [
    CoworkingService,
    PrismaService,
    CoworkingRepository,
    LocationRepository,
  ],
})
export class CoworkingModule {}
