import { Module } from '@nestjs/common';
import { FacilitiesService } from './facilities.service';
import { FacilitiesController } from './facilities.controller';
import {PrismaService} from "../prisma.service";

@Module({
  controllers: [FacilitiesController],
  providers: [FacilitiesService, PrismaService],
})
export class FacilitiesModule {}
