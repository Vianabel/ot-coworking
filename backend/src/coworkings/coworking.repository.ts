import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CoworkingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async coworkingExists(coworkingId: number): Promise<boolean> {
    const result = await this.prisma.coworking.findUnique({
      where: { id: coworkingId },
      select: { id: true },
    });
    return result !== null;
  }

  async getCoworkingByIdWithPicture(coworkingId: number) {
    return this.prisma.coworking.findUnique({
      where: { id: coworkingId },
      include: {
        Pictures: true,
      },
    });
  }

  async getCoworkingByIdWithPicturesAndFacilities(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      include: {
        Pictures: true,
        Facilities: {
          include: {
            FacilityType: {
              include: {
                FacilityCategory: true,
                Properties: true,
              },
            },
          },
        },
      },
    });
  }

  async getCoworkingByIdWithLocation(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      include: { Location: true },
    });
  }

  async createCoworking(roleId: string, dto: CreateCoworkingDto) {
    return this.prisma.coworking.create({
      data: {
        name: dto.name,
        capacity: dto.capacity,
        openingTime: new Date(dto.openingTime),
        closingTime: new Date(dto.closingTime),
        description: dto.description,
        dateWhenOpen: new Date(dto.dateWhenOpen),
        status: dto.status,
        locationId: dto.locationId,
        categoryId: dto.categoryId,
        userId: roleId,
        price: dto.price,
      },
    });
  }

  async updateCoworking(id: number, dto: UpdateCoworkingDto) {
    return this.prisma.coworking.update({
      where: { id },
      data: {
        name: dto.name,
        capacity: dto.capacity,
        openingTime: new Date(dto.openingTime),
        closingTime: new Date(dto.closingTime),
        description: dto.description,
        dateWhenOpen: new Date(dto.dateWhenOpen),
        status: dto.status,
        locationId: dto.locationId,
        categoryId: dto.categoryId,
        price: dto.price,
      },
    });
  }

  async deleteCoworking(id: number) {
    await this.prisma.coworking.delete({
      where: { id: id },
    });
  }

  async findFilteredCoworking(
    where: Prisma.CoworkingWhereInput,
    skip: number,
    take: number,
    orderBy: any,
    include: any,
  ) {
    const [data, total] = await Promise.all([
      this.prisma.coworking.findMany({ where, skip, take, orderBy, include }),
      this.prisma.coworking.count({ where }),
    ]);
    return { data, total };
  }

  async getCoworkingByIdWithFacilities(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      include: {
        Facilities: true,
      },
    });
  }

  async copyFacilities(facilities: any[]) {
    return this.prisma.facilityToCoworking.createMany({
      data: facilities,
    });
  }

  async getCoworkingByIdTime(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      select: { openingTime: true, closingTime: true },
    });
  }
}
