import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class FacilityCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getAllFacilityCategories() {
    return this.prisma.facilityCategory.findMany();
  }

  async getFacilityCategoryById(id: number) {
    return this.prisma.facilityCategory.findUnique({
      where: { id: id },
    });
  }

  async getFacilityCategoryByName(name: string) {
    return this.prisma.facilityCategory.findUnique({
      where: { name: name },
    });
  }

  async createFacilityCategory(name: string) {
    return this.prisma.facilityCategory.create({
      data: { name: name },
    });
  }

  async updateFacilityCategory(id: number, name: string) {
    return this.prisma.facilityCategory.update({
      where: { id: id },
      data: {
        name: name,
      },
    });
  }

  async deleteFacilityCategory(id: number) {
    return this.prisma.facilityCategory.delete({
      where: { id: id },
    });
  }
}
