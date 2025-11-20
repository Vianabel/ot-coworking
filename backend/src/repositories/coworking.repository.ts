import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../dto/coworking.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CoworkingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    return this.prisma.coworking.findMany({
      include: { Pictures: true, Location: true },
      where: { status: true },
    });
  }

  async getByIdWithPicture(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      include: { Pictures: true },
    });
  }

  async getById(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      include: { Pictures: true },
    });
  }

  async getByIdWithAll(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id },
      include: {
        Pictures: true,
        Location: true,
        Category: true,
        Facilities: {
          include: {
            FacilityType: true,
          },
        },
      },
    });
  }

  async getByIdWithLocation(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      include: { Location: true },
    });
  }

  async getWithPagination(skip: number, take: number) {
    const [coworkings, totalCount] = await Promise.all([
      this.prisma.coworking.findMany({
        skip,
        take,
        include: { Pictures: true },
      }),
      this.prisma.coworking.count(),
    ]);

    return { coworkings, totalCount };
  }

  async create(roleId: string, dto: CreateCoworkingDto) {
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

  async update(id: number, dto: UpdateCoworkingDto) {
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

  async delete(id: number) {
    await this.prisma.coworking.delete({
      where: { id: id },
    });
  }

  async findFiltered(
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

  async getByIdWithFacilities(id: number) {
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

  async getByIdTime(id: number) {
    return this.prisma.coworking.findUnique({
      where: { id: id },
      select: { openingTime: true, closingTime: true },
    });
  }
}
