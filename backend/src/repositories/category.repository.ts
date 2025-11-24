import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getAllCategories() {
    return this.prisma.category.findMany();
  }

  async getCategoryById(id: number) {
    return this.prisma.category.findUnique({ where: { id: id } });
  }

  async getCategoryByName(name: string) {
    return this.prisma.category.findUnique({ where: { name: name } });
  }

  async createCategory(name: string) {
    return this.prisma.category.create({ data: { name: name } });
  }

  async updateCategory(id: number, name: string) {
    return this.prisma.category.update({
      where: { id: id },
      data: {
        name: name,
      },
    });
  }

  async deleteCategory(id: number) {
    return this.prisma.category.delete({ where: { id: id } });
  }
}
