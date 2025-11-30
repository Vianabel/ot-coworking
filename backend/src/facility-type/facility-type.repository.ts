import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  AddFacilityToCoworkingDto,
  UpdateFacilityQuantityDto,
} from '../dto/facility-type.dto';

@Injectable()
export class FacilityTypeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getFacilityTypesWithPagination(skip: number, take: number) {
    const [facilityTypes, total] = await Promise.all([
      this.prisma.facilityType.findMany({
        skip,
        take,
        include: {
          FacilityCategory: true,
          Properties: true,
        },
      }),
      this.prisma.facilityType.count(),
    ]);

    return { facilityTypes, total };
  }

  async getAllFacilityTypes() {
    return this.prisma.facilityType.findMany({
      include: {
        FacilityCategory: true,
        Properties: true,
      },
    });
  }

  async getFacilityTypeById(id: number) {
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

  async createFacilityType(id: number) {
    return this.prisma.facilityType.create({
      data: {
        facilityCategoryId: id,
      },
    });
  }

  async updateFacilityType(id: number, facilityCategoryId: number) {
    return this.prisma.facilityType.update({
      where: { id: id },
      data: {
        facilityCategoryId: facilityCategoryId,
      },
    });
  }

  async addFacilityToCoworking(dto: AddFacilityToCoworkingDto) {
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

  async updateFacilityQuantity(dto: UpdateFacilityQuantityDto) {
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

  async deleteFacilityType(id: number) {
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

  async deleteFacilityFromCoworking(id: number) {
    return this.prisma.facilityToCoworking.delete({
      where: { id: id },
    });
  }
}
