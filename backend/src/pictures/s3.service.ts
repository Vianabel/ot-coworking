import { Inject, Injectable } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import * as dotenv from 'dotenv';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

dotenv.config();

@Injectable()
export class S3Service {
  private s3Client: S3Client;
  private bucketName: string;

  constructor(
    @Inject(PinoLogger) private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    this.logger.setContext(S3Service.name);
    const accessKeyId = process.env.S3_ACCESS_KEY;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
    const endpoint = process.env.S3_URL;
    const bucketName = process.env.S3_BACKET_NAME;

    this.logger.debug('Инициализация S3 сервиса', {
      hasAccessKey: !!accessKeyId,
      hasSecret: !!secretAccessKey,
      endpoint,
      bucketName,
    });

    if (!accessKeyId || !secretAccessKey || !endpoint || !bucketName) {
      this.logger.error('Отсутствуют обязательные переменные окружения для S3');
      throw new Error(
        'Missing required S3 configuration in environment variables',
      );
    }

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true,
    });

    this.bucketName = bucketName;
    this.logger.info('S3 сервис успешно инициализирован');
  }

  @LogExecution()
  async uploadFile(
    file: Buffer,
    key: string,
    contentType: string,
  ): Promise<string> {
    return this.metricsService.trackOperation<string>(
      's3',
      'upload_file',
      'system',
      async () => {
        this.logger.info(`Загрузка файла в S3: ${key}`, {
          contentType,
          fileSize: file.length,
          bucket: this.bucketName,
        });

        const command = new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: file,
          ContentType: contentType,
        });

        try {
          await this.s3Client.send(command);
          const fileUrl = `${process.env.S3_URL}/${this.bucketName}/${key}`;
          this.logger.info(`Файл успешно загружен в S3: ${fileUrl}`, {
            key,
            url: fileUrl,
          });
          return fileUrl;
        } catch (error) {
          this.logger.error(`Ошибка загрузки файла в S3: ${key}`, {
            error: error.message,
            stack: error.stack,
            bucket: this.bucketName,
          });
          throw error;
        }
      },
    );
  }

  @LogExecution()
  async deleteFile(key: string): Promise<void> {
    return this.metricsService.trackOperation<void>(
      's3',
      'delete_file',
      'system',
      async () => {
        this.logger.info(`Удаление файла из S3: ${key}`, {
          bucket: this.bucketName,
        });
        const command = new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        });

        try {
          await this.s3Client.send(command);
          this.logger.info(`Файл успешно удален из S3: ${key}`);
        } catch (error) {
          this.logger.error(`Ошибка удаления файла из S3: ${key}`, {
            error: error.message,
            stack: error.stack,
            bucket: this.bucketName,
          });
          throw error;
        }
      },
    );
  }

  generateFileName(originalName: string): string {
    const randomName = Array(32)
      .fill(null)
      .map(() => Math.round(Math.random() * 16).toString(16))
      .join('');
    const extension = originalName.split('.').pop();
    const fileName = `images/${randomName}.${extension}`;
    this.logger.debug(`Сгенерировано имя файла: ${fileName}`, {
      originalName,
      generatedName: fileName,
    });
    return fileName;
  }
}
