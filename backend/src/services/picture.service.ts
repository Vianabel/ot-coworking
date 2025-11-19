import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PictureRepository } from '../repositories/picture.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';
import { S3Service } from './s3.service';

@Injectable()
export class PictureService {
  constructor(
    private pictureRepository: PictureRepository,
    private coworkingRepository: CoworkingRepository,
    private s3Service: S3Service,
  ) {}

  async getPictures(coworkingId: number) {
    return this.pictureRepository.getByCoworkingId(coworkingId);
  }

  async getPictureById(pictureId: number) {
    return this.pictureRepository.getById(pictureId);
  }

  async addPicture(file: Express.Multer.File, coworkingId: number) {
    if (file.size > 2 * 1024 * 1024) {
      throw new BadRequestException('Размер файла не должен превышать 2 МБ');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Файл должен быть изображением');
    }

    const existingCoworking =
      await this.coworkingRepository.getById(coworkingId);

    if (!existingCoworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const imageCount =
      await this.pictureRepository.getCountByCoworkingId(coworkingId);

    if (imageCount >= 10) {
      throw new ConflictException('Коворкинг имеет 10 или более изображений');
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

    return this.pictureRepository.create(createDto);
  }

  async updatePicture(
    id: number,
    file: Express.Multer.File,
    coworkingId?: number,
  ) {
    if (file.size > 2 * 1024 * 1024) {
      throw new BadRequestException('Размер файла не должен превышать 2 МБ');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Файл должен быть изображением');
    }

    const existingPicture = await this.pictureRepository.getById(id);

    if (!existingPicture) {
      throw new NotFoundException('Изображение не найдено');
    }

    if (existingPicture.linkToPicture) {
      const oldFileKey = existingPicture.linkToPicture.split('/').pop();
      if (oldFileKey) {
        await this.s3Service.deleteFile(`images/${oldFileKey}`);
      }
    }

    const fileName = this.s3Service.generateFileName(file.originalname);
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

    return this.pictureRepository.update(id, updateDto);
  }

  async deletePicture(id: number) {
    const existingPicture = await this.pictureRepository.getById(id);

    if (!existingPicture) {
      throw new NotFoundException('Изображение не найдено');
    }

    if (existingPicture.linkToPicture) {
      const fileKey = existingPicture.linkToPicture.split('/').pop();
      if (fileKey) {
        await this.s3Service.deleteFile(`images/${fileKey}`);
      }
    }

    await this.pictureRepository.delete(id);

    return { message: 'Изображение удалено' };
  }
}
