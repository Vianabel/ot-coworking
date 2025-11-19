import { Module } from '@nestjs/common';
import { FavoriteService } from '../services/favorite.service';
import { FavoriteController } from '../controllers/favorite.controller';
import { PrismaService } from '../prisma.service';
import { FavoriteRepository } from '../repositories/favorite.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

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
