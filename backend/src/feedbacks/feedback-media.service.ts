import { BadRequestException, Injectable } from '@nestjs/common';
import { S3Service } from '../pictures/s3.service';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../metrics/metrics.service';
import { MediaType } from '@prisma/client';

export interface ProcessedPhoto {
  mediaType: MediaType;
  mediaUrl: string;
  thumbnailUrl?: string | null;
}

export interface ProcessedVideo {
  mediaType: MediaType;
  mediaUrl: string;
  thumbnailUrl: string | null;
}

@Injectable()
export class FeedbackMediaService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(FeedbackMediaService.name);
  }

  async processPhotos(
    photos: Express.Multer.File[],
  ): Promise<ProcessedPhoto[]> {
    if (!photos || photos.length === 0) return [];

    if (photos.length > 5) {
      throw new BadRequestException('Максимум 5 фотографий можно прикрепить');
    }

    const processedPhotos: ProcessedPhoto[] = [];

    for (const photo of photos) {
      if (!photo.mimetype.startsWith('image/')) {
        throw new BadRequestException(
          `Файл ${photo.originalname} не является изображением`,
        );
      }

      if (photo.size > 2 * 1024 * 1024) {
        throw new BadRequestException(
          `Размер файла ${photo.originalname} не должен превышать 2 МБ`,
        );
      }

      const fileName = this.s3Service.generateFileName(photo.originalname);
      const fileUrl = await this.s3Service.uploadFile(
        photo.buffer,
        `feedback/media/${fileName}`,
        photo.mimetype,
      );

      processedPhotos.push({
        mediaType: MediaType.PHOTO,
        mediaUrl: fileUrl,
      });
    }

    return processedPhotos;
  }

  async processVideo(
    video: Express.Multer.File,
  ): Promise<ProcessedVideo | null> {
    if (!video) return null;

    if (!video.mimetype.startsWith('video/')) {
      throw new BadRequestException('Файл должен быть видео');
    }

    if (video.size > 100 * 1024 * 1024) {
      throw new BadRequestException('Размер видео не должен превышать 100 МБ');
    }

    const estimatedDuration = this.estimateVideoDuration(video);
    if (estimatedDuration > 60) {
      // 60 секунд
      throw new BadRequestException(
        'Длительность видео не должна превышать 1 минуту',
      );
    }

    const fileName = this.s3Service.generateFileName(video.originalname);
    const fileUrl = await this.s3Service.uploadFile(
      video.buffer,
      `feedback/media/${fileName}`,
      video.mimetype,
    );

    // Генерация превью для видео (в реальном проекте)
    const thumbnailUrl = await this.generateVideoThumbnail(video);

    return {
      mediaType: MediaType.VIDEO,
      mediaUrl: fileUrl,
      thumbnailUrl,
    };
  }

  private estimateVideoDuration(video: Express.Multer.File): number {
    // Примерная оценка: 1 МБ = 5 секунд видео в 720p
    // В реальном проекте нужно анализировать метаданные видео
    return Math.floor(video.size / (200 * 1024)); // ~200 KB/сек
  }

  private async generateVideoThumbnail(
    video: Express.Multer.File,
  ): Promise<string | null> {
    // В реальном проекте нужно использовать ffmpeg для генерации превью
    // Здесь возвращаем null, можно использовать сервис для генерации превью
    return null;
  }

  async deleteMedia(mediaUrl: string) {
    if (!mediaUrl) return;

    try {
      const key = this.extractS3Key(mediaUrl);
      if (key) {
        await this.s3Service.deleteFile(key);
      }
    } catch (error: any) {
      this.logger.error(`Ошибка удаления медиа: ${error.message}`);
    }
  }

  private extractS3Key(url: string): string | null {
    try {
      const urlParts = new URL(url);
      const pathParts = urlParts.pathname.split('/');
      const bucketName = process.env.S3_BACKET_NAME;

      if (!bucketName) {
        this.logger.error(
          'S3_BACKET_NAME is not defined in environment variables',
        );
        return null;
      }

      const bucketIndex = pathParts.indexOf(bucketName);
      if (bucketIndex !== -1) {
        return pathParts.slice(bucketIndex + 1).join('/');
      }
      return null;
    } catch {
      return null;
    }
  }
}
