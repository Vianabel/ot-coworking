import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePictureDto, UpdatePictureDto } from '../dto/picture.dto';
import { PictureRepository } from '../repositories/picture.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';

@Injectable()
export class PictureService {
  constructor(
    private pictureRepository: PictureRepository,
    private coworkingRepository: CoworkingRepository,
  ) {}

  async getPictures(coworkingId: number) {
    return this.pictureRepository.getByCoworkingId(coworkingId);
  }

  async getPictureById(pictureId: number) {
    return this.pictureRepository.getById(pictureId);
  }

  async addPicture(dto: CreatePictureDto) {
    const existingCoworking = await this.coworkingRepository.getById(
      dto.coworkingId,
    );

    if (!existingCoworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const imageCount = await this.pictureRepository.getCountByCoworkingId(
      dto.coworkingId,
    );

    if (imageCount >= 10) {
      throw new ConflictException('Коворкинг имеет 10 или более изображений');
    }

    return this.pictureRepository.create(dto);
  }

  async updatePicture(id: number, dto: UpdatePictureDto) {
    const existingPicture = await this.pictureRepository.getById(id);

    if (!existingPicture) {
      throw new NotFoundException('Изображение не найдено');
    }

    return this.pictureRepository.update(id, dto);
  }

  async deletePicture(id: number) {
    const existingPicture = await this.pictureRepository.getById(id);

    if (!existingPicture) {
      throw new NotFoundException('Изображение не найдено');
    }

    await this.pictureRepository.delete(id);

    return { message: 'Изображение удалено' };
  }
}
