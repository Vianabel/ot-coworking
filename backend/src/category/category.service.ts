import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { CreateCategoryDto, UpdateCategoryDto } from "../dto/category.dto";
import { CategoryRepository } from "../repositories/category.repository";

@Injectable()
export class CategoryService {
  constructor(
    private readonly prisma: PrismaService,
    private categoryRepository: CategoryRepository,
  ) {}

  async getAllCategory() {
    return this.categoryRepository.getAll();
  }

  async getCategoryById(id: number) {
    return this.categoryRepository.getCategoryById(id);
  }

  async addCategory(dto: CreateCategoryDto) {
    const existingCategory = await this.categoryRepository.getCategoryByName(dto.name);

    if (existingCategory) {
      throw new BadRequestException("This category already exists");
    }

    return await this.categoryRepository.createCategory(dto.name);
  }

  async updateCategory(id: number, dto: UpdateCategoryDto) {
    const existingCategory = await this.categoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new BadRequestException("Category not found");
    }

    const duplicateCategory = await this.categoryRepository.getCategoryByName(dto.name);

    if (duplicateCategory) {
      throw new BadRequestException("This category already exists");
    }

    return await this.categoryRepository.updateCategory(id, UpdateCategoryDto.name);
  }

  async deleteCategory(id: number) {
    const existingCategory = await this.categoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new BadRequestException("Category not found");
    }

    await this.categoryRepository.deleteCategory(id);

    return { message: "Category successfully deleted" };
  }
}
