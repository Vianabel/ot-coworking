import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePropertyDto, UpdatePropertyDto } from './property.dto';

@Injectable()
export class PropertyService {
    constructor(private readonly prisma: PrismaService) {}

    async getPropertiesByFacilityType(facilityTypeId: number) {
        const properties = await this.prisma.property.findMany({
            where: { facilityTypeId },
        });

        if (!properties || properties.length === 0) {
            throw new BadRequestException('No properties found for the specified Facility Type');
        }

        return properties;
    }

    async getPropertyById(id:number){
        const property = await this.prisma.property.findUnique({
            where:{id:id}
        })
        if (!property) {
            throw new NotFoundException(`Property with ID ${id} not found`);
        }
        return property
    }

    async addProperty(dto: CreatePropertyDto) {
        const facilityType = await this.prisma.facilityType.findUnique({
            where: { id: dto.facilityTypeId },
        });

        if (!facilityType) {
            throw new BadRequestException('Facility Type not found');
        }

        const property = await this.prisma.property.create({
            data: {
                name: dto.name,
                value: dto.value,
                facilityTypeId: dto.facilityTypeId,
            },
        });

        return property;
    }

    async updateProperty(id: number, dto: UpdatePropertyDto) {
        const existingProperty = await this.prisma.property.findUnique({
            where: { id },
        });

        if (!existingProperty) {
            throw new BadRequestException('Property not found');
        }

        const updatedProperty = await this.prisma.property.update({
            where: { id },
            data: {
                name: dto.name,
                value: dto.value,
            },
        });

        return updatedProperty;
    }

    async deleteProperty(id: number) {
        const existingProperty = await this.prisma.property.findUnique({
            where: { id },
        });

        if (!existingProperty) {
            throw new BadRequestException('Property not found');
        }

        await this.prisma.property.delete({
            where: { id },
        });

        return { message: 'Property successfully deleted' };
    }
}
