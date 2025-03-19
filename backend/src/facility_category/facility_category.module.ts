import { Module } from '@nestjs/common';
import { FacilityCategoryService } from './facility_category.service';
import { FacilityCategoryController } from './facility_category.controller';
import {PrismaService} from "../prisma.service";

@Module({
  controllers: [FacilityCategoryController],
  providers: [FacilityCategoryService, PrismaService],
})
export class FacilityCategoryModule {}
