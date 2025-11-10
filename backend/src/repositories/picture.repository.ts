import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PictureDto, UpdatePictureDto } from '../dto/picture.dto';

@Injectable()
export class PictureRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getByCoworkingId(coworkingId: number) {
    return this.prisma.picture.findMany({
      where: {
        coworkingId: coworkingId,
      },
    });
  }

  async getById(pictureId: number) {
    return this.prisma.picture.findUnique({
      where: {
        id: pictureId,
      },
    });
  }

  async getCountByCoworkingId(coworkingId: number) {
    return this.prisma.picture.count({
      where: {
        coworkingId: coworkingId,
      },
    });
  }

  async create(dto: PictureDto) {
    return this.prisma.picture.create({
      data: {
        linkToPicture: dto.linkToPicture,
        coworkingId: dto.coworkingId,
      },
    });
  }

  async update(id: number, dto: UpdatePictureDto) {
    return this.prisma.picture.update({
      where: { id: id },
      data: {
        linkToPicture: dto.linkToPicture,
        coworkingId: dto.coworkingId,
      },
    });
  }

  async delete(id: number) {
    return this.prisma.picture.delete({
      where: { id: id },
    });
  }
}
