import { Module } from '@nestjs/common';
import { FacilityCategoryService } from '../services/facility_category.service';
import { FacilityCategoryController } from '../controllers/facility_category.controller';
import { PrismaService } from '../prisma.service';
import { FacilityCategoryRepository } from '../repositories/facility_category.repository';

@Module({
  controllers: [FacilityCategoryController],
  providers: [
    FacilityCategoryService,
    PrismaService,
    FacilityCategoryRepository,
  ],
})
export class FacilityCategoryModule {}
