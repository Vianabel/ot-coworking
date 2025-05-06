import {BadRequestException, Injectable, InternalServerErrorException} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreateCoworkingDto, UpdateCoworkingDto} from "./coworking.dto";
import {Prisma} from "@prisma/client";

@Injectable()
export class CoworkingService {
    constructor(private readonly prisma:PrismaService) {}

    async getAllCoworkings(page: number = 1, limit: number = 12) {
        const skip = (page - 1) * limit;
        const take = limit;

        const [coworkings, totalCount] = await Promise.all([
            this.prisma.coworking.findMany({
                skip,
                take,
                include: { Pictures: true }
            }),
            this.prisma.coworking.count()
        ]);

        return {
            data: coworkings,
            total: totalCount,
            page,
            totalPages: Math.ceil(totalCount / limit),
        };
    }

    async getAllCoworkingsWithoutPagination() {
        return this.prisma.coworking.findMany({ include: { Pictures: true } });
    }

    async getCoworkingById(id:number){
        const coworking = await this.prisma.coworking.findUnique({
            where:{id:id},
            include: { Pictures: true },
        })

        if(!coworking){
            throw new BadRequestException('Coworking not found');
        }

        return coworking;
    }

    async addCoworking(roleId:string, dto: CreateCoworkingDto){//TODO:доделать проверку существования
        // const existingCoworking = await this.prisma.coworking.findUnique({
        //     where: { locationId: dto.locationId },
        // });
        //
        // if(existingCoworking){
        //     throw new BadRequestException('Coworking with this name already exists');
        // }

        const coworking = await this.prisma.coworking.create({
            data:{
                name:dto.name,
                capacity:dto.capacity,
                openingTime:new Date(dto.openingTime),
                closingTime:new Date(dto.closingTime),
                description:dto.description,
                dateWhenOpen:new Date(dto.dateWhenOpen),
                status:dto.status,
                locationId:dto.locationId,
                categoryId:dto.categoryId,
                adminId:roleId
            },
        })

        return coworking;
    }

    async updateCoworking(id:number, dto: UpdateCoworkingDto){
        const existingCoworking = await this.prisma.coworking.findUnique({
            where: { id: id },
        });

        if(!existingCoworking){
            throw new BadRequestException('Coworking not found');
        }

        const updatedCoworking = await this.prisma.coworking.update({
            where: { id : id },
            data:{
                name:dto.name,
                capacity:dto.capacity,
                openingTime:new Date(dto.openingTime),
                closingTime:new Date(dto.closingTime),
                description:dto.description,
                dateWhenOpen:new Date(dto.dateWhenOpen),
                status:dto.status,
                locationId:dto.locationId,
                categoryId:dto.categoryId,
            },
        })

        return updatedCoworking
    }

    async deleteCoworking(id:number){
        const existingCoworking = await this.prisma.coworking.findUnique({
            where: { id: id },
        });

        if(!existingCoworking){
            throw new BadRequestException('Coworking not found');
        }

        await this.prisma.coworking.delete({
            where:{id:id}
        })

        return { message: 'Coworking successfully deleted' };
    }

    async getFilteredCoworkings(
        filters: {
            capacity?: number;
            minPrice?: number;
            maxPrice?: number;
            city?: string;
            categoryId?: number;
            facilityTypeIds?: number[];
        },
        page: number = 1,
        limit: number = 12
    ) {
        if (isNaN(page) || page < 1) page = 1;
        if (isNaN(limit) || limit < 1) limit = 12;

        const skip = (page - 1) * limit;
        const take = limit;

        const where: Prisma.CoworkingWhereInput = {};

        if (filters.capacity && filters.capacity > 0) {
            where.capacity = { gte: filters.capacity };
        }

        if (filters.city) {
            where.Location = {
                city: {
                    equals: filters.city,
                    mode: 'insensitive'
                }
            };
        }

        if (filters.categoryId && filters.categoryId > 0) {
            where.categoryId = filters.categoryId;
        }

        if (filters.minPrice || filters.maxPrice) {
            where.Pricing = {
                some: {
                    price: {
                        ...(filters.minPrice && { gte: filters.minPrice }),
                        ...(filters.maxPrice && { lte: filters.maxPrice })
                    }
                }
            };
        }

        if (filters.facilityTypeIds?.length) {
            where.Facilities = {
                some: {
                    facilityTypeId: { in: filters.facilityTypeIds }
                }
            };
        }

        try {
            const [coworkings, totalCount] = await Promise.all([
                this.prisma.coworking.findMany({
                    skip,
                    take,
                    where,
                    include: {
                        Location: true,
                        Category: true,
                        Pricing: true,
                        Facilities: {
                            include: {
                                FacilityType: {
                                    include: {
                                        FacilityCategory: true,
                                        Properties: true
                                    }
                                }
                            }
                        }
                    }
                }),
                this.prisma.coworking.count({ where })
            ]);

            return {
                data: coworkings,
                total: totalCount,
                page,
                totalPages: Math.ceil(totalCount / limit),
            };
        } catch (error) {
            console.error('Database error:', error);
            throw new InternalServerErrorException('Failed to fetch coworkings');
        }
    }
}
