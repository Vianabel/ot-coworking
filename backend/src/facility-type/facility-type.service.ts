import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
    AddCoworkingFacilityTypesDto, AddFacilityToCoworkingDto,
    CreateFacilityTypeDto,
    UpdateCoworkingFacilityTypesDto, UpdateFacilityQuantityDto,
    UpdateFacilityTypeDto
} from './facility-type.dto';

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


    async addFacilityToCoworking(dto: AddFacilityToCoworkingDto) {
        return this.prisma.facilityToCoworking.upsert({
            where: {
                coworkingId_facilityTypeId: {
                    coworkingId: dto.coworkingId,
                    facilityTypeId: dto.facilityTypeId
                }
            },
            update: {
                quantity: { increment: dto.quantity }
            },
            create: {
                coworkingId: dto.coworkingId,
                facilityTypeId: dto.facilityTypeId,
                quantity: dto.quantity
            }
        });
    }

    async updateFacilityQuantity(dto: UpdateFacilityQuantityDto) {
        if (dto.newQuantity === 0) {
            return this.prisma.facilityToCoworking.delete({
                where: {
                    coworkingId_facilityTypeId: {
                        coworkingId: dto.coworkingId,
                        facilityTypeId: dto.facilityTypeId
                    }
                }
            });
        }

        return this.prisma.facilityToCoworking.update({
            where: {
                coworkingId_facilityTypeId: {
                    coworkingId: dto.coworkingId,
                    facilityTypeId: dto.facilityTypeId
                }
            },
            data: { quantity: dto.newQuantity }
        });
    }

    async getFacilityTypesByCoworkingId(coworkingId: number) {
        return this.prisma.facilityToCoworking.findMany({
            where: { coworkingId },
            include: {
                FacilityType: {
                    include: {
                        FacilityCategory: true,
                        Properties: true
                    }
                }
            }
        });
    }

    async deleteFacilityFromCoworking(coworkingId: number, facilityTypeId: number) {
        const relation = await this.prisma.facilityToCoworking.findUnique({
            where: {
                coworkingId_facilityTypeId: { coworkingId, facilityTypeId }
            }
        });

        if (!relation) {
            throw new NotFoundException('Facility not found in coworking');
        }

        await this.prisma.facilityToCoworking.delete({
            where: { id: relation.id }
        });

        return { message: 'Facility removed successfully' };
    }
}
