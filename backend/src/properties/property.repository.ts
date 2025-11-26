import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePropertyDto, UpdatePropertyDto } from '../dto/property.dto';

@Injectable()
export class PropertyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getPropertiesByFacilityType(facilityTypeId: number) {
    return this.prisma.property.findMany({
      where: { facilityTypeId },
    });
  }

  async getPropertyById(id: number) {
    return this.prisma.property.findUnique({
      where: { id: id },
    });
  }

  async createProperty(dto: CreatePropertyDto) {
    return this.prisma.property.create({
      data: {
        name: dto.name,
        value: dto.value,
        facilityTypeId: dto.facilityTypeId,
      },
    });
  }

  async updateProperty(id: number, dto: UpdatePropertyDto) {
    return this.prisma.property.update({
      where: { id },
      data: {
        name: dto.name,
        value: dto.value,
      },
    });
  }

  async deleteProperty(id: number) {
    return this.prisma.property.delete({
      where: { id },
    });
  }
}
