import { Module } from "@nestjs/common";
import { ClientsService } from "./clients.service";
import { ClientsController } from "./clients.controller";
import { PrismaService } from "../prisma.service";
import { ClientRepository } from "../repositories/client.repository";

@Module({
  controllers: [ClientsController],
  providers: [ClientsService, PrismaService, ClientRepository],
})
export class ClientsModule {}
