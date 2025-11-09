import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { CreatePropertyDto, UpdatePropertyDto } from "../dto/property.dto";
import { PropertyRepository } from "../repositories/property.repository";
import { FacilityTypeRepository } from "../repositories/facility-type.repository";

@Injectable()
export class PropertyService {
  constructor(
    private readonly prisma: PrismaService,
    private propertyRepository: PropertyRepository,
    private facilityTypeRepository: FacilityTypeRepository,
  ) {}

  async getPropertiesByFacilityType(facilityTypeId: number) {
    const properties = await this.propertyRepository.getByFacilityType(facilityTypeId);

    if (!properties || properties.length === 0) {
      throw new BadRequestException("No properties found for the specified Facility Type");
    }

    return properties;
  }

  async getPropertyById(id: number) {
    const property = await this.propertyRepository.getById(id);
    if (!property) {
      throw new NotFoundException(`Property with ID ${id} not found`);
    }
    return property;
  }

  async addProperty(dto: CreatePropertyDto) {
    const facilityType = await this.facilityTypeRepository.getTypeById(dto.facilityTypeId);

    if (!facilityType) {
      throw new BadRequestException("Facility Type not found");
    }

    return await this.propertyRepository.create(dto);
  }

  async updateProperty(id: number, dto: UpdatePropertyDto) {
    const existingProperty = await this.propertyRepository.getById(id);

    if (!existingProperty) {
      throw new BadRequestException("Property not found");
    }

    return await this.propertyRepository.update(id, dto);
  }

  async deleteProperty(id: number) {
    const existingProperty = await this.propertyRepository.getById(id);

    if (!existingProperty) {
      throw new BadRequestException("Property not found");
    }

    await this.propertyRepository.delete(id);

    return { message: "Property successfully deleted" };
  }
}
