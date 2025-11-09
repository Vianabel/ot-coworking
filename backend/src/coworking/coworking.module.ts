import { Module } from "@nestjs/common";
import { CoworkingService } from "./coworking.service";
import { CoworkingController } from "./coworking.controller";
import { PrismaService } from "../prisma.service";
import { CoworkingRepository } from "../repositories/coworking.repository";

@Module({
  controllers: [CoworkingController],
  providers: [CoworkingService, PrismaService, CoworkingRepository],
})
export class CoworkingModule {}
