import {BadRequestException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreatePricingDto, UpdatePricingDto} from "./pricing.dto";

@Injectable()
export class PricingService {
    constructor(private readonly prisma:PrismaService) {}

    async getPricingsForCoworking(id: number){
        return this.prisma.pricing.findMany({
            where:{coworkingId:id}
        })
    }

    async addPriceForCoworking(dto:CreatePricingDto){//TODO: надо как-то поменять передачу id
        const newPrice = await this.prisma.pricing.create({
            data:{
                coworkingId:dto.coworkingId,
                rate:dto.rate,
                price:dto.price
            }
        })

        return newPrice
    }

    async updatePriceForCoworking(id: number, dto:UpdatePricingDto){
        const existingPrice = await this.prisma.pricing.findUnique({
            where:{id:id}
        })

        if(!existingPrice){
            throw new BadRequestException('This price not found');
        }

        const updatedPrice = await this.prisma.pricing.update({
            where:{id:id},
            data:{
                coworkingId:dto.coworkingId,
                rate:dto.rate,
                price:dto.price
            }
        })

        return updatedPrice
    }

    async deletePriceForCoworking(id:number){
        const existingPrice = await this.prisma.pricing.findUnique({
            where:{id:id}
        })

        if(!existingPrice){
            throw new BadRequestException('This price not found');
        }

        await this.prisma.pricing.delete({
            where:{id:id}
        })

        return { message : 'Price successfully deleted' }
    }
}
