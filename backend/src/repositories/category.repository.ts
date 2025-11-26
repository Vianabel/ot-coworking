import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Category } from '@prisma/client';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getCategories(): Promise<Category[]> {
    return this.prisma.category.findMany();
  }

  async getCategoryById(id: number): Promise<Category> {
    return this.prisma.category.findUniqueOrThrow({ where: { id: id } });
  }

  async getCategoryByName(name: string): Promise<Category> {
    return this.prisma.category.findUniqueOrThrow({ where: { name: name } });
  }

  async createCategory(name: string): Promise<Category> {
    return this.prisma.category.create({ data: { name: name } });
  }

  async updateCategory(id: number, name: string): Promise<Category> {
    return this.prisma.category.update({
      where: { id: id },
      data: {
        name: name,
      },
    });
  }

  async deleteCategory(id: number): Promise<Category> {
    return this.prisma.category.delete({ where: { id: id } });
  }
}
