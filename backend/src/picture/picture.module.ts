import { Module } from '@nestjs/common';
import { PictureService } from './picture.service';
import { PictureController } from './picture.controller';
import { PrismaService } from '../prisma.service';
import { PictureRepository } from '../repositories/picture.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Module({
  controllers: [PictureController],
  providers: [
    PictureService,
    PrismaService,
    PictureRepository,
    CoworkingRepository,
  ],
})
export class PictureModule {}
