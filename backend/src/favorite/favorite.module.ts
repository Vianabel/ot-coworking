import { Module } from '@nestjs/common';
import { FavoriteService } from './favorite.service';
import { FavoriteController } from './favorite.controller';
import { PrismaService } from '../prisma.service';
import { FavoriteRepository } from './favorite.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';

@Module({
  controllers: [FavoriteController],
  providers: [
    FavoriteService,
    PrismaService,
    FavoriteRepository,
    CoworkingRepository,
  ],
  exports: [FavoriteService],
})
export class FavoriteModule {}
