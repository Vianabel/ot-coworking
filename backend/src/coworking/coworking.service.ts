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
        return this.prisma.coworking.findMany({ include: { Pictures: true, Location:true }, where:{status:true}});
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
                adminId:roleId,
                price: dto.price,
            },
        })

        return coworking;
    }

    async updateCoworking(id:number, dto: UpdateCoworkingDto){
        const existingCoworking = await this.prisma.coworking.findUnique({
            where: { id: id },
        });

        if(!existingCoworking){
            throw new BadRequestException('Коворкинг не найден');
        }

        console.log('DTO получен для обновления:', dto);

        try {
            const updatedCoworking = await this.prisma.coworking.update({
                where: { id },
                data: {
                    name: dto.name,
                    capacity: dto.capacity,
                    openingTime: new Date(dto.openingTime),
                    closingTime: new Date(dto.closingTime),
                    description: dto.description,
                    dateWhenOpen: new Date(dto.dateWhenOpen),
                    status: dto.status,
                    locationId: dto.locationId,
                    categoryId: dto.categoryId,
                    price: dto.price,
                },
            });
            return updatedCoworking;
        } catch (e) {
            console.error('Ошибка при обновлении коворкинга:', e);
            throw new BadRequestException('Ошибка при обновлении коворкинга');
        }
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
            status?: boolean;
            sort?: string;
        },
        page = 1,
        limit = 12,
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
                    mode: 'insensitive',
                },
            };
        }

        if (filters.categoryId && filters.categoryId > 0) {
            where.categoryId = filters.categoryId;
        }

        if (filters.minPrice != null || filters.maxPrice != null) {
            where.price = {
                ...(filters.minPrice != null && { gte: filters.minPrice }),
                ...(filters.maxPrice != null && { lte: filters.maxPrice }),
            };
        }

        if (filters.facilityTypeIds?.length) {
            where.AND = filters.facilityTypeIds.map((ftId) => ({
                Facilities: { some: { facilityTypeId: ftId } },
            }));
        }

        if (filters.status !== undefined) {
            where.status = filters.status;
        }

        let orderBy: any = {};
        switch (filters.sort) {
            case 'rating_desc':
                orderBy = {
                    Feedback: { _avg: { rating: 'desc' } }
                };
                break;
            case 'capacity_desc':
                orderBy = { capacity: 'desc' };
                break;
            case 'price_asc':
                orderBy = { price: 'asc' };
                break;
            case 'price_desc':
                orderBy = { price: 'desc' };
                break;
            default:
                orderBy = {};
        }

        try {
            const [data, total] = await Promise.all([
                this.prisma.coworking.findMany({
                    where,
                    skip,
                    take,
                    include: {
                        Pictures: true,
                        Location: true,
                        Category: true,
                        Facilities: {
                            include: {
                                FacilityType: {
                                    include: { FacilityCategory: true, Properties: true },
                                },
                            },
                        },
                        Feedback: filters.sort === 'rating_desc' ? true : false,
                    },
                    orderBy: orderBy,
                }),
                this.prisma.coworking.count({ where }),
            ]);

            return {
                data,
                total,
                page,
                totalPages: Math.ceil(total / limit),
            };
        } catch (error) {
            console.error('Database error:', error);
            throw new InternalServerErrorException('Failed to fetch coworkings');
        }
    }
}
