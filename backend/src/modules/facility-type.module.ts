import { Module } from '@nestjs/common';
import { FacilityTypeService } from '../services/facility-type.service';
import { FacilityTypeController } from '../controllers/facility-type.controller';
import { PrismaService } from '../prisma.service';
import { FacilityTypeRepository } from '../repositories/facility-type.repository';

@Module({
  controllers: [FacilityTypeController],
  providers: [FacilityTypeService, PrismaService, FacilityTypeRepository],
})
export class FacilityTypeModule {}
