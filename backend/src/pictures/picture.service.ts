import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PictureRepository } from './picture.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { S3Service } from './s3.service';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class PictureService {
  constructor(
    private pictureRepository: PictureRepository,
    private coworkingRepository: CoworkingRepository,
    private s3Service: S3Service,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    this.logger.setContext(PictureService.name);
  }

  @LogExecution()
  async getPictureById(pictureId: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'picture',
      'get_by_id',
      userRole,
      async () => {
        this.logger.info(`Поиск картинки с ID: ${pictureId}`);
        const picture = await this.pictureRepository.getPictureById(pictureId);
        if (!picture) {
          this.logger.warn(`Картинка с ID ${pictureId} не найдена`);
          throw new NotFoundException('Картинка не найдена');
        }

        this.logger.debug(
          `Найдена картинка для коворкинга: ${picture.coworkingId}`,
        );
        return picture;
      },
    );
  }

  async addPicture(
    file: Express.Multer.File,
    coworkingId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'picture',
      'add',
      userRole,
      async () => {
        if (file.size > 2 * 1024 * 1024) {
          throw new BadRequestException(
            'Размер файла не должен превышать 2 МБ',
          );
        }

        if (!file.mimetype.startsWith('image/')) {
          throw new BadRequestException('Файл должен быть изображением');
        }

        const existingCoworking =
          await this.coworkingRepository.coworkingExists(coworkingId);

        if (!existingCoworking) {
          throw new NotFoundException('Коворкинг не найден');
        }

        const imageCount =
          await this.pictureRepository.getPictureCountByCoworkingId(
            coworkingId,
          );

        if (imageCount >= 10) {
          throw new ConflictException(
            'Коворкинг имеет 10 или более изображений',
          );
        }

        const fileName = this.s3Service.generateFileName(file.originalname);
        const fileUrl = await this.s3Service.uploadFile(
          file.buffer,
          fileName,
          file.mimetype,
        );

        const createDto = {
          coworkingId: coworkingId,
          linkToPicture: fileUrl,
        };

        return this.pictureRepository.createPicture(createDto);
      },
    );
  }

  @LogExecution()
  async updatePicture(
    id: number,
    file: Express.Multer.File,
    coworkingId?: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'picture',
      'update',
      userRole,
      async () => {
        this.logger.info(`Обновление картинки ID: ${id}`, {
          pictureId: id,
          coworkingId,
          fileInfo: {
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
          },
        });
        if (file.size > 2 * 1024 * 1024) {
          this.logger.warn(
            `Файл превышает допустимый размер: ${file.size} байт`,
          );
          throw new BadRequestException(
            'Размер файла не должен превышать 2 МБ',
          );
        }

        if (!file.mimetype.startsWith('image/')) {
          this.logger.warn(`Неверный тип файла: ${file.mimetype}`);
          throw new BadRequestException('Файл должен быть изображением');
        }

        const existingPicture = await this.pictureRepository.getPictureById(id);

        if (!existingPicture) {
          this.logger.warn(`Картинка с ID ${id} не найдена для обновления`);
          throw new NotFoundException('Изображение не найдено');
        }

        if (existingPicture.linkToPicture) {
          this.logger.debug(
            `Удаление старого файла из S3: ${existingPicture.linkToPicture}`,
          );
          const oldFileKey = existingPicture.linkToPicture.split('/').pop();
          if (oldFileKey) {
            await this.s3Service.deleteFile(`images/${oldFileKey}`);
          }
        }

        this.logger.debug(`Генерация имени файла для: ${file.originalname}`);
        const fileName = this.s3Service.generateFileName(file.originalname);
        this.logger.info(`Загрузка нового файла в S3: ${fileName}`, {
          fileName,
          contentType: file.mimetype,
        });
        const fileUrl = await this.s3Service.uploadFile(
          file.buffer,
          fileName,
          file.mimetype,
        );

        const updateDto: any = {
          linkToPicture: fileUrl,
        };

        if (coworkingId !== undefined) {
          updateDto.coworkingId = coworkingId;
        }

        this.logger.info(`Картинка ID: ${id} успешно обновлена`, {
          pictureId: id,
          newFileUrl: fileUrl,
        });
        return this.pictureRepository.updatePicture(id, updateDto);
      },
    );
  }

  @LogExecution()
  async deletePicture(id: number, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<{ message: string }>(
      'picture',
      'delete',
      userRole,
      async () => {
        this.logger.info(`Удаление картинки ID: ${id}`);
        const existingPicture = await this.pictureRepository.getPictureById(id);

        if (!existingPicture) {
          this.logger.warn(`Картинка с ID ${id} не найдена для удаления`);
          throw new NotFoundException('Изображение не найдено');
        }

        if (existingPicture.linkToPicture) {
          this.logger.debug(
            `Удаление файла из S3: ${existingPicture.linkToPicture}`,
          );
          const fileKey = existingPicture.linkToPicture.split('/').pop();
          if (fileKey) {
            await this.s3Service.deleteFile(`images/${fileKey}`);
          }
        }

        await this.pictureRepository.deletePicture(id);

        this.logger.info(`Картинка ID: ${id} успешно удалена`, {
          pictureId: id,
          coworkingId: existingPicture.coworkingId,
        });
        return { message: 'Изображение удалено' };
      },
    );
  }

  async addPictures(
    files: Express.Multer.File[],
    coworkingId: number,
    userRole: string = 'anonymous',
  ): Promise<any[]> {
    return this.metricsService.trackOperation<any[]>(
      'picture',
      'add_bulk',
      userRole,
      async () => {
        const existingCoworking =
          await this.coworkingRepository.coworkingExists(coworkingId);
        if (!existingCoworking) {
          throw new NotFoundException('Коворкинг не найден');
        }

        const currentCount =
          await this.pictureRepository.getPictureCountByCoworkingId(
            coworkingId,
          );
        if (currentCount + files.length > 10) {
          throw new BadRequestException(
            `Максимум 10 изображений на коворкинг. Сейчас ${currentCount}, вы пытаетесь добавить ${files.length}.`,
          );
        }

        for (const file of files) {
          if (file.size > 2 * 1024 * 1024) {
            throw new BadRequestException(
              `Файл ${file.originalname} превышает 2 МБ`,
            );
          }
          if (!file.mimetype.startsWith('image/')) {
            throw new BadRequestException(
              `Файл ${file.originalname} не является изображением`,
            );
          }
        }

        const uploadPromises = files.map(async (file) => {
          const fileName = this.s3Service.generateFileName(file.originalname);
          const fileUrl = await this.s3Service.uploadFile(
            file.buffer,
            fileName,
            file.mimetype,
          );
          return { linkToPicture: fileUrl, coworkingId };
        });

        const pictureData = await Promise.all(uploadPromises);

        const createdPictures =
          await this.pictureRepository.createPictures(pictureData);

        this.logger.info(
          `Добавлено ${createdPictures.length} изображений для коворкинга ${coworkingId}`,
        );
        return createdPictures;
      },
    );
  }
}
