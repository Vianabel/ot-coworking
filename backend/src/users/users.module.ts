import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import {PrismaService} from "../prisma.service";
import {TokenService} from "./token.service";

@Module({
  controllers: [UsersController],
  providers: [UsersService, PrismaService, TokenService],
  exports: [TokenService],
})
export class UsersModule {}
