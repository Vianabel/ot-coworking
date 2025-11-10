import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  AddFacilityToCoworkingDto,
  CreateFacilityTypeDto,
  UpdateFacilityQuantityDto,
  UpdateFacilityTypeDto,
} from '../dto/facility-type.dto';
import { FacilityTypeRepository } from '../repositories/facility-type.repository';

@Injectable()
export class FacilityTypeService {
  constructor(
    private readonly prisma: PrismaService,
    private facilityTypeRepository: FacilityTypeRepository,
  ) {}

  async getAllFacilityTypes() {
    return this.facilityTypeRepository.getAll();
  }

  async getFacilityTypeById(id: number) {
    return this.facilityTypeRepository.getById(id);
  }

  async addFacilityType(dto: CreateFacilityTypeDto) {
    const facilityCategory = await this.facilityTypeRepository.findUnique(
      dto.facilityCategoryId,
    );

    if (!facilityCategory) {
      throw new BadRequestException('Категория оборудования не найдена');
    }

    return await this.facilityTypeRepository.create(dto.facilityCategoryId);
  }

  async updateFacilityType(id: number, dto: UpdateFacilityTypeDto) {
    const existingFacilityType =
      await this.facilityTypeRepository.getTypeById(id);

    if (!existingFacilityType) {
      throw new BadRequestException('Тип оборудования не найден');
    }

    return await this.facilityTypeRepository.update(id, dto.facilityCategoryId);
  }

  async deleteFacilityType(id: number) {
    const existingFacilityType =
      await this.facilityTypeRepository.getTypeById(id);

    if (!existingFacilityType) {
      throw new BadRequestException('Тип оборудования не найден');
    }

    await this.facilityTypeRepository.delete(id);

    return { message: 'Тип оборудования удалён' };
  }

  async addFacilityToCoworking(dto: AddFacilityToCoworkingDto) {
    return this.facilityTypeRepository.addToCoworking(dto);
  }

  async updateFacilityQuantity(dto: UpdateFacilityQuantityDto) {
    return this.facilityTypeRepository.updateQuantity(dto);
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

    await this.facilityTypeRepository.deleteToCoworking(relation.id);

    return { message: 'Оборудование удалено из коворкинга' };
  }
}
