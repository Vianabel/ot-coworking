import { Module } from '@nestjs/common';
import { FacilityTypeService } from './facility-type.service';
import { FacilityTypeController } from './facility-type.controller';
import {PrismaService} from "../prisma.service";

@Module({
  controllers: [FacilityTypeController],
  providers: [FacilityTypeService, PrismaService],
})
export class FacilityTypeModule {}
