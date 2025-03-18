import { Module } from '@nestjs/common';
import { CoworkingService } from './coworking.service';
import { CoworkingController } from './coworking.controller';
import {PrismaService} from "../prisma.service";

@Module({
  controllers: [CoworkingController],
  providers: [CoworkingService, PrismaService],
})
export class CoworkingModule {}
