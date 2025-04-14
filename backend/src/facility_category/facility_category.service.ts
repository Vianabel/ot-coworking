import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateFacilityCategoryDto, UpdateFacilityCategoryDto } from './facility_category.dto';

@Injectable()
export class FacilityCategoryService {
    constructor(private readonly prisma: PrismaService) {}

    async getAllFacilityCategories() {
        return this.prisma.facilityCategory.findMany();
    }

    async getFacilityCategoryById(id:number) {
        return this.prisma.facilityCategory.findUnique({
            where:{id:id}
        });
    }

    async addFacilityCategory(dto: CreateFacilityCategoryDto) {
        const existingCategory = await this.prisma.facilityCategory.findUnique({
            where: { name: dto.name },
        });

        if (existingCategory) {
            throw new BadRequestException('This facility category already exists');
        }

        const facilityCategory = await this.prisma.facilityCategory.create({
            data: { name: dto.name },
        });

        return facilityCategory;
    }

    async updateFacilityCategory(id: number, dto: UpdateFacilityCategoryDto) {
        const existingCategory = await this.prisma.facilityCategory.findUnique({
            where: { id: id },
        });

        if (!existingCategory) {
            throw new BadRequestException('Facility category not found');
        }

        const duplicateCategory = await this.prisma.facilityCategory.findUnique({
            where: { name: dto.name },
        });

        if (duplicateCategory) {
            throw new BadRequestException('A facility category with this name already exists');
        }

        const updatedCategory = await this.prisma.facilityCategory.update({
            where: { id: id },
            data: {
                name: dto.name,
            },
        });

        return updatedCategory;
    }

    async deleteFacilityCategory(id: number) {
        const existingCategory = await this.prisma.facilityCategory.findUnique({
            where: { id: id },
        });

        if (!existingCategory) {
            throw new BadRequestException('Facility category not found');
        }

        await this.prisma.facilityCategory.delete({
            where: { id: id },
        });

        return { message: 'Facility category successfully deleted' };
    }
}
