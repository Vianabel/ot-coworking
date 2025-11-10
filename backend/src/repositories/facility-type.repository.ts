import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  AddFacilityToCoworkingDto,
  UpdateFacilityQuantityDto,
} from '../dto/facility-type.dto';

@Injectable()
export class FacilityTypeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    return this.prisma.facilityType.findMany({
      include: {
        FacilityCategory: true,
        Properties: true,
      },
    });
  }

  async getById(id: number) {
    return this.prisma.facilityType.findMany({
      where: { id: id },
      include: {
        FacilityCategory: true,
        Properties: true,
      },
    });
  }

  async getTypeById(id: number) {
    return this.prisma.facilityType.findUnique({
      where: { id: id },
    });
  }

  async findUnique(id: number) {
    return this.prisma.facilityCategory.findUnique({
      where: { id: id },
    });
  }

  async create(id: number) {
    return this.prisma.facilityType.create({
      data: {
        facilityCategoryId: id,
      },
    });
  }

  async update(id: number, facilityCategoryId: number) {
    return this.prisma.facilityType.update({
      where: { id: id },
      data: {
        facilityCategoryId: facilityCategoryId,
      },
    });
  }

  async addToCoworking(dto: AddFacilityToCoworkingDto) {
    return this.prisma.facilityToCoworking.upsert({
      where: {
        coworkingId_facilityTypeId: {
          coworkingId: dto.coworkingId,
          facilityTypeId: dto.facilityTypeId,
        },
      },
      update: {
        quantity: { increment: dto.quantity },
      },
      create: {
        coworkingId: dto.coworkingId,
        facilityTypeId: dto.facilityTypeId,
        quantity: dto.quantity,
      },
    });
  }

  async updateQuantity(dto: UpdateFacilityQuantityDto) {
    if (dto.newQuantity === 0) {
      return this.prisma.facilityToCoworking.delete({
        where: {
          coworkingId_facilityTypeId: {
            coworkingId: dto.coworkingId,
            facilityTypeId: dto.facilityTypeId,
          },
        },
      });
    }

    return this.prisma.facilityToCoworking.update({
      where: {
        coworkingId_facilityTypeId: {
          coworkingId: dto.coworkingId,
          facilityTypeId: dto.facilityTypeId,
        },
      },
      data: { quantity: dto.newQuantity },
    });
  }

  async getByCoworkingId(coworkingId: number) {
    return this.prisma.facilityToCoworking.findMany({
      where: { coworkingId },
      include: {
        FacilityType: {
          include: {
            FacilityCategory: true,
            Properties: true,
          },
        },
      },
    });
  }

  async delete(id: number) {
    return this.prisma.facilityType.delete({
      where: { id: id },
    });
  }

  async findRelationWithCoworking(coworkingId: number, facilityTypeId: number) {
    return this.prisma.facilityToCoworking.findUnique({
      where: {
        coworkingId_facilityTypeId: { coworkingId, facilityTypeId },
      },
    });
  }

  async deleteToCoworking(id: number) {
    return this.prisma.facilityToCoworking.delete({
      where: { id: id },
    });
  }
}
