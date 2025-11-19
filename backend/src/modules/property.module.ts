import { Module } from '@nestjs/common';
import { PropertyService } from '../services/property.service';
import { PropertyController } from '../controllers/property.controller';
import { PrismaService } from '../prisma.service';
import { PropertyRepository } from '../repositories/property.repository';
import { FacilityTypeRepository } from '../repositories/facility-type.repository';

@Module({
  controllers: [PropertyController],
  providers: [
    PropertyService,
    PrismaService,
    PropertyRepository,
    FacilityTypeRepository,
  ],
})
export class PropertyModule {}
