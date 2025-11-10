import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class FacilityCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getAllCategories() {
    return this.prisma.facilityCategory.findMany();
  }

  async getCategoryById(id: number) {
    return this.prisma.facilityCategory.findUnique({
      where: { id: id },
    });
  }

  async getCategoriesByName(name: string) {
    return this.prisma.facilityCategory.findUnique({
      where: { name: name },
    });
  }

  async create(name: string) {
    return this.prisma.facilityCategory.create({
      data: { name: name },
    });
  }

  async update(id: number, name: string) {
    return this.prisma.facilityCategory.update({
      where: { id: id },
      data: {
        name: name,
      },
    });
  }

  async delete(id: number) {
    return this.prisma.facilityCategory.delete({
      where: { id: id },
    });
  }
}
