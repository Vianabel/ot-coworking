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
      await this.propertyRepository.getPropertiesByFacilityType(facilityTypeId);

    if (!properties) {
      throw new NotFoundException(
        'Не найдено свойств для указанного типа оборудования',
      );
    }

    if (properties.length === 0) {
      return {};
    }

    return properties;
  }

  async getPropertyById(id: number) {
    const property = await this.propertyRepository.getPropertyById(id);
    if (!property) {
      throw new NotFoundException(`Свойство с ID ${id} не найдено`);
    }
    return property;
  }

  async createProperty(dto: CreatePropertyDto) {
    const facilityType = await this.facilityTypeRepository.getTypeById(
      dto.facilityTypeId,
    );

    if (!facilityType) {
      throw new NotFoundException('Тип оборудования не найден');
    }

    return await this.propertyRepository.createProperty(dto);
  }

  async updateProperty(id: number, dto: UpdatePropertyDto) {
    const existingProperty = await this.propertyRepository.getPropertyById(id);

    if (!existingProperty) {
      throw new NotFoundException('Свойство не найдено');
    }

    return await this.propertyRepository.updateProperty(id, dto);
  }

  async deleteProperty(id: number) {
    const existingProperty = await this.propertyRepository.getPropertyById(id);

    if (!existingProperty) {
      throw new NotFoundException('Свойство не найдено');
    }

    await this.propertyRepository.deleteProperty(id);

    return { message: 'Свойство удалено' };
  }
}
