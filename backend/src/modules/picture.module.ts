import { Module } from '@nestjs/common';
import { PictureService } from '../services/picture.service';
import { PictureController } from '../controllers/picture.controller';
import { PrismaService } from '../prisma.service';
import { PictureRepository } from '../repositories/picture.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';
import { S3Service } from '../services/s3.service';

@Module({
  controllers: [PictureController],
  providers: [
    PictureService,
    PrismaService,
    PictureRepository,
    CoworkingRepository,
    S3Service,
  ],
})
export class PictureModule {}
