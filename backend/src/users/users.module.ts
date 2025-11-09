import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { PrismaService } from "../prisma.service";
import { EmailModule } from "../email/email.module";
import { TokenModule } from "../token/token.module";
import { UserRepository } from "../repositories/user.repository";

@Module({
  controllers: [UsersController],
  providers: [UsersService, PrismaService, UserRepository],
  imports: [EmailModule, TokenModule],
  exports: [UsersService],
})
export class UsersModule {}
