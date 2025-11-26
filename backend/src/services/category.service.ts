import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { CategoryRepository } from '../repositories/category.repository';
import { Category } from '@prisma/client';

@Injectable()
export class CategoryService {
  constructor(private categoryRepository: CategoryRepository) {}

  async getCategories(): Promise<Category[]> {
    return this.categoryRepository.getCategories();
  }

  async getCategoryById(id: number): Promise<Category> {
    const category = await this.categoryRepository.getCategoryById(id);
    if (!category) {
      throw new NotFoundException(`Категория с таким id ${id} не найдена`);
    }
    return category;
  }

  async createCategory(dto: CreateCategoryDto): Promise<Category> {
    const existingCategory = await this.categoryRepository.getCategoryByName(
      dto.name,
    );

    if (existingCategory) {
      throw new ConflictException('Эта категория уже существует');
    }

    return await this.categoryRepository.createCategory(dto.name);
  }

  async updateCategory(id: number, dto: UpdateCategoryDto): Promise<Category> {
    const existingCategory = await this.categoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new NotFoundException('Категория не найдена');
    }

    const duplicateCategory = await this.categoryRepository.getCategoryByName(
      dto.name,
    );

    if (duplicateCategory) {
      throw new ConflictException('Эта категория уже существует');
    }

    return await this.categoryRepository.updateCategory(id, dto.name);
  }

  async deleteCategory(id: number): Promise<{ message: string }> {
    const existingCategory = await this.categoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new NotFoundException('Категория не найдена');
    }

    await this.categoryRepository.deleteCategory(id);

    return { message: 'Категория успешно удалена' };
  }
}
