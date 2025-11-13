import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePropertyDto, UpdatePropertyDto } from '../dto/property.dto';
import { PropertyRepository } from '../repositories/property.repository';
import { FacilityTypeRepository } from '../repositories/facility-type.repository';

@Injectable()
export class PropertyService {
  constructor(
    private propertyRepository: PropertyRepository,
    private facilityTypeRepository: FacilityTypeRepository,
  ) {}

  async getPropertiesByFacilityType(facilityTypeId: number) {
    const properties =
      await this.propertyRepository.getByFacilityType(facilityTypeId);

    if (!properties || properties.length === 0) {
      throw new NotFoundException(
        'Не найдено свойств для указанного типа оборудования',
      );
    }

    return properties;
  }

  async getPropertyById(id: number) {
    const property = await this.propertyRepository.getById(id);
    if (!property) {
      throw new NotFoundException(`Свойство с ID ${id} не найдено`);
    }
    return property;
  }

  async addProperty(dto: CreatePropertyDto) {
    const facilityType = await this.facilityTypeRepository.getTypeById(
      dto.facilityTypeId,
    );

    if (!facilityType) {
      throw new NotFoundException('Тип оборудования не найден');
    }

    return await this.propertyRepository.create(dto);
  }

  async updateProperty(id: number, dto: UpdatePropertyDto) {
    const existingProperty = await this.propertyRepository.getById(id);

    if (!existingProperty) {
      throw new NotFoundException('Свойство не найдено');
    }

    return await this.propertyRepository.update(id, dto);
  }

  async deleteProperty(id: number) {
    const existingProperty = await this.propertyRepository.getById(id);

    if (!existingProperty) {
      throw new NotFoundException('Свойство не найдено');
    }

    await this.propertyRepository.delete(id);

    return { message: 'Свойство удалено' };
  }
}
