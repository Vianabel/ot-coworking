import { Module } from '@nestjs/common';
import { CoworkingService } from '../services/coworking.service';
import { CoworkingController } from '../controllers/coworking.controller';
import { PrismaService } from '../prisma.service';
import { CoworkingRepository } from '../repositories/coworking.repository';
import { LocationRepository } from '../repositories/location.repository';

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
