import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateFacilityTypeDto, UpdateFacilityTypeDto } from './facility-type.dto';

@Injectable()
export class FacilityTypeService {
    constructor(private readonly prisma: PrismaService) {}

    async getAllFacilityTypes() {
        return this.prisma.facilityType.findMany({
            include: {
                FacilityCategory: true,
                Properties: true,
            },
        });
    }

    async getFacilityTypeById(id:number) {
        return this.prisma.facilityType.findMany({
            where:{id:id},
            include: {
                FacilityCategory: true,
                Properties: true,
            },
        });
    }

    async addFacilityType(dto: CreateFacilityTypeDto) {
        const facilityCategory = await this.prisma.facilityCategory.findUnique({
            where: { id: dto.facilityCategoryId },
        });

        if (!facilityCategory) {
            throw new BadRequestException('Facility category not found');
        }

        const facilityType = await this.prisma.facilityType.create({
            data: {
                facilityCategoryId: dto.facilityCategoryId,
            },
        });

        return facilityType;
    }

    async updateFacilityType(id: number, dto: UpdateFacilityTypeDto) {
        const existingFacilityType = await this.prisma.facilityType.findUnique({
            where: { id: id },
        });

        if (!existingFacilityType) {
            throw new BadRequestException('Facility type not found');
        }

        const updatedFacilityType = await this.prisma.facilityType.update({
            where: { id: id },
            data: {
                facilityCategoryId: dto.facilityCategoryId,
            },
        });

        return updatedFacilityType;
    }

    async deleteFacilityType(id: number) {
        const existingFacilityType = await this.prisma.facilityType.findUnique({
            where: { id: id },
        });

        if (!existingFacilityType) {
            throw new BadRequestException('Facility type not found');
        }

        await this.prisma.facilityType.delete({
            where: { id: id },
        });

        return { message: 'Facility type successfully deleted' };
    }
}
