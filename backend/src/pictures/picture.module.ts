import { Module } from '@nestjs/common';
import { PictureService } from './picture.service';
import { PictureController } from './picture.controller';
import { PrismaService } from '../prisma.service';
import { PictureRepository } from './picture.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { S3Service } from './s3.service';
import { MetricsModule } from '../metrics/metrics.module';
import { CoworkingModule } from '../coworkings/coworking.module';

@Module({
  controllers: [PictureController],
  providers: [
    PictureService,
    PrismaService,
    PictureRepository,
    CoworkingRepository,
    S3Service,
  ],
  imports: [CoworkingModule, MetricsModule],
})
export class PictureModule {}
