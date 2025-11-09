import { Module } from "@nestjs/common";
import { FacilityTypeService } from "./facility-type.service";
import { FacilityTypeController } from "./facility-type.controller";
import { PrismaService } from "../prisma.service";
import { FacilityTypeRepository } from "../repositories/facility-type.repository";

@Module({
  controllers: [FacilityTypeController],
  providers: [FacilityTypeService, PrismaService, FacilityTypeRepository],
})
export class FacilityTypeModule {}
