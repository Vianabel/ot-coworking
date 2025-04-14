import {BadRequestException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreateCoworkingDto, UpdateCoworkingDto} from "./coworking.dto";

@Injectable()
export class CoworkingService {
    constructor(private readonly prisma:PrismaService) {}

    async getAllCoworking(){
        return this.prisma.coworking.findMany({include: { Pictures: true }})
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
}
