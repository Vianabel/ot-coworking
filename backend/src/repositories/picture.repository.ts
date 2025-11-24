import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePictureDto, UpdatePictureDto } from '../dto/picture.dto';

@Injectable()
export class PictureRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getPictureById(pictureId: number) {
    return this.prisma.picture.findUnique({
      where: {
        id: pictureId,
      },
    });
  }

  async getPictureCountByCoworkingId(coworkingId: number) {
    return this.prisma.picture.count({
      where: {
        coworkingId: coworkingId,
      },
    });
  }

  async createPicture(dto: CreatePictureDto) {
    return this.prisma.picture.create({
      data: {
        linkToPicture: dto.linkToPicture,
        coworkingId: dto.coworkingId,
      },
    });
  }

  async updatePicture(id: number, dto: UpdatePictureDto) {
    return this.prisma.picture.update({
      where: { id: id },
      data: {
        ...(dto.linkToPicture && { linkToPicture: dto.linkToPicture }),
        ...(dto.coworkingId && { coworkingId: dto.coworkingId }),
      },
    });
  }

  async deletePicture(id: number) {
    return this.prisma.picture.delete({
      where: { id: id },
    });
  }
}
