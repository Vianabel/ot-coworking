import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../dto/facility-type.dto';
import { FacilityTypeRepository } from './facility-type.repository';

@Injectable()
export class FacilityTypeService {
  constructor(private facilityTypeRepository: FacilityTypeRepository) {}

  async getFacilityTypes(page: number = 1, limit: number = 12) {
    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 12;

    const skip = (page - 1) * limit;
    const { facilityTypes, total } =
      await this.facilityTypeRepository.getFacilityTypesWithPagination(
        skip,
        limit,
      );

    return {
      data: facilityTypes,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getAllFacilityTypes() {
    return this.facilityTypeRepository.getAllFacilityTypes();
  }

  async getFacilityTypeById(id: number) {
    return this.facilityTypeRepository.getFacilityTypeById(id);
  }

  async createFacilityType(dto: CreateFacilityTypeDto) {
    const facilityCategory = await this.facilityTypeRepository.findUnique(
      dto.facilityCategoryId,
    );

    if (!facilityCategory) {
      throw new NotFoundException('Категория оборудования не найдена');
    }

    return await this.facilityTypeRepository.createFacilityType(
      dto.facilityCategoryId,
    );
  }

  async updateFacilityType(id: number, dto: UpdateFacilityTypeDto) {
    const existingFacilityType =
      await this.facilityTypeRepository.getTypeById(id);

    if (!existingFacilityType) {
      throw new NotFoundException('Тип оборудования не найден');
    }

    return await this.facilityTypeRepository.updateFacilityType(
      id,
      dto.facilityCategoryId,
    );
  }

  async deleteFacilityType(id: number) {
    const existingFacilityType =
      await this.facilityTypeRepository.getTypeById(id);

    if (!existingFacilityType) {
      throw new NotFoundException('Тип оборудования не найден');
    }

    await this.facilityTypeRepository.deleteFacilityType(id);

    return { message: 'Тип оборудования удалён' };
  }

  async addFacilityToCoworking(dto: AddFacilityToCoworkingDto) {
    return this.facilityTypeRepository.addFacilityToCoworking(dto);
  }

  async updateFacilityQuantity(dto: UpdateFacilityQuantityDto) {
    return this.facilityTypeRepository.updateFacilityQuantity(dto);
  }

  async getFacilityTypesByCoworkingId(coworkingId: number) {
    return this.facilityTypeRepository.getByCoworkingId(coworkingId);
  }

  async deleteFacilityFromCoworking(
    coworkingId: number,
    facilityTypeId: number,
  ) {
    const relation =
      await this.facilityTypeRepository.findRelationWithCoworking(
        coworkingId,
        facilityTypeId,
      );

    if (!relation) {
      throw new NotFoundException('Оборудование не найдено в коворкинге');
    }

    await this.facilityTypeRepository.deleteFacilityFromCoworking(relation.id);

    return { message: 'Оборудование удалено из коворкинга' };
  }
}
