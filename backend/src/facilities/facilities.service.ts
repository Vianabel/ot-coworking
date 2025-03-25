import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateFacilitiesDto, UpdateFacilitiesDto } from './facilities.dto';

@Injectable()
export class FacilitiesService {
    constructor(private readonly prisma: PrismaService) {}

    async getFacilitiesByCoworkingId(coworkingId: number) {//TODO: надо посмотреть что на фронт кидать ещё
        const facilities = await this.prisma.facilities.findMany({
            where: { coworkingId },
            include: {
                FacilityType: true,
            },
        });

        if (!facilities || facilities.length === 0) {
            throw new BadRequestException('No facilities found for the specified coworking space');
        }

        return facilities;
    }

    async addFacility(dto: CreateFacilitiesDto) {
        const coworking = await this.prisma.coworking.findUnique({
            where: { id: dto.coworkingId },
        });

        if (!coworking) {
            throw new BadRequestException('Coworking space not found');
        }

        const facilityType = await this.prisma.facilityType.findUnique({
            where: { id: dto.facilityTypeId },
        });

        if (!facilityType) {
            throw new BadRequestException('Facility type not found');
        }

        const facility = await this.prisma.facilities.create({
            data: {
                coworkingId: dto.coworkingId,
                facilityTypeId: dto.facilityTypeId,
            },
        });

        return facility;
    }

    async updateFacility(id: number, dto: UpdateFacilitiesDto) {
        const existingFacility = await this.prisma.facilities.findUnique({
            where: { id },
        });

        if (!existingFacility) {
            throw new BadRequestException('Facility not found');
        }

        const facility = await this.prisma.facilities.update({
            where: { id },
            data: {
                coworkingId: dto.coworkingId,
                facilityTypeId: dto.facilityTypeId,
            },
        });

        return facility;
    }

    async deleteFacility(id: number) {
        const existingFacility = await this.prisma.facilities.findUnique({
            where: { id },
        });

        if (!existingFacility) {
            throw new BadRequestException('Facility not found');
        }

        await this.prisma.facilities.delete({
            where: { id },
        });

        return { message: 'Facility successfully deleted' };
    }
}
