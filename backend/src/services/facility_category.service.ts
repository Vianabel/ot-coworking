import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateFacilityCategoryDto,
  UpdateFacilityCategoryDto,
} from '../dto/facility_category.dto';
import { FacilityCategoryRepository } from '../repositories/facility_category.repository';

@Injectable()
export class FacilityCategoryService {
  constructor(private facilityCategoryRepository: FacilityCategoryRepository) {}

  async getAllFacilityCategories() {
    return this.facilityCategoryRepository.getAllCategories();
  }

  async getFacilityCategoryById(id: number) {
    return this.facilityCategoryRepository.getCategoryById(id);
  }

  async addFacilityCategory(dto: CreateFacilityCategoryDto) {
    const existingCategory =
      await this.facilityCategoryRepository.getCategoriesByName(dto.name);

    if (existingCategory) {
      throw new ConflictException('Категория оборудования уже существует');
    }

    return await this.facilityCategoryRepository.create(dto.name);
  }

  async updateFacilityCategory(id: number, dto: UpdateFacilityCategoryDto) {
    const existingCategory =
      await this.facilityCategoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new NotFoundException('Категория оборудования не найдена');
    }

    const duplicateCategory =
      await this.facilityCategoryRepository.getCategoriesByName(dto.name);

    if (duplicateCategory) {
      throw new ConflictException(
        'Категория оборудования с таким именем существует',
      );
    }

    return await this.facilityCategoryRepository.update(id, dto.name);
  }

  async deleteFacilityCategory(id: number) {
    const existingCategory =
      await this.facilityCategoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new NotFoundException('Категория оборудования не найдена');
    }

    await this.facilityCategoryRepository.delete(id);

    return { message: 'Категория оборудования удалена' };
  }
}
