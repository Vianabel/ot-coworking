import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { CreateFacilityCategoryDto, UpdateFacilityCategoryDto } from "../dto/facility_category.dto";
import { FacilityCategoryRepository } from "../repositories/facility_category.repository";

@Injectable()
export class FacilityCategoryService {
  constructor(
    private readonly prisma: PrismaService,
    private facilityCategoryRepository: FacilityCategoryRepository,
  ) {}

  async getAllFacilityCategories() {
    return this.facilityCategoryRepository.getAllCategories();
  }

  async getFacilityCategoryById(id: number) {
    return this.facilityCategoryRepository.getCategoryById(id);
  }

  async addFacilityCategory(dto: CreateFacilityCategoryDto) {
    const existingCategory = await this.facilityCategoryRepository.getCategoriesByName(dto.name);

    if (existingCategory) {
      throw new BadRequestException("This facility category already exists");
    }

    return await this.facilityCategoryRepository.create(dto.name);
  }

  async updateFacilityCategory(id: number, dto: UpdateFacilityCategoryDto) {
    const existingCategory = await this.facilityCategoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new BadRequestException("Facility category not found");
    }

    const duplicateCategory = await this.facilityCategoryRepository.getCategoriesByName(dto.name);

    if (duplicateCategory) {
      throw new BadRequestException("A facility category with this name already exists");
    }

    return await this.facilityCategoryRepository.update(id, dto.name);
  }

  async deleteFacilityCategory(id: number) {
    const existingCategory = await this.facilityCategoryRepository.getCategoryById(id);

    if (!existingCategory) {
      throw new BadRequestException("Facility category not found");
    }

    await this.facilityCategoryRepository.delete(id);

    return { message: "Facility category successfully deleted" };
  }
}
