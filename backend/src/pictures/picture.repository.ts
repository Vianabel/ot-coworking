import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePictureDto, UpdatePictureDto } from '../dto/picture.dto';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class PictureRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PictureRepository.name);
  }

  async getPictureById(pictureId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'picture',
      'find_by_id',
      'picture',
      async () => {
        return this.prisma.picture.findUnique({
          where: {
            id: pictureId,
          },
        });
      },
    );
  }

  async getPictureCountByCoworkingId(coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<number>(
      'picture',
      'count_by_coworking',
      'picture',
      async () => {
        return this.prisma.picture.count({
          where: {
            coworkingId: coworkingId,
          },
        });
      },
    );
  }

  async createPicture(dto: CreatePictureDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'picture',
      'create',
      'picture',
      async () => {
        return this.prisma.picture.create({
          data: {
            linkToPicture: dto.linkToPicture,
            coworkingId: dto.coworkingId,
          },
        });
      },
    );
  }

  async updatePicture(id: number, dto: UpdatePictureDto) {
    return this.metricsService.trackDatabaseQuery<any>(
      'picture',
      'update',
      'picture',
      async () => {
        return this.prisma.picture.update({
          where: { id: id },
          data: {
            ...(dto.linkToPicture && { linkToPicture: dto.linkToPicture }),
            ...(dto.coworkingId && { coworkingId: dto.coworkingId }),
          },
        });
      },
    );
  }

  async deletePicture(id: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'picture',
      'delete',
      'picture',
      async () => {
        return this.prisma.picture.delete({
          where: { id: id },
        });
      },
    );
  }

  async createPictures(
    data: { linkToPicture: string; coworkingId: number }[],
  ): Promise<any[]> {
    return this.metricsService.trackDatabaseQuery(
      'picture',
      'create_many',
      'picture',
      async () => {
        return this.prisma.$transaction(async (prisma) => {
          const results: any[] = [];
          for (const item of data) {
            const picture = await prisma.picture.create({ data: item });
            results.push(picture);
          }
          return results;
        });
      },
    );
  }
}
