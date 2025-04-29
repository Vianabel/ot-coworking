import {BadRequestException, Injectable} from '@nestjs/common';
import {PrismaService} from "../prisma.service";
import {CreatePictureDto, DeletePictureDto, UpdatePictureDto} from "./picture.dto";

@Injectable()
export class PictureService {
    constructor(private readonly prisma:PrismaService) {}

    async getPictures(coworkingId: number){
        return this.prisma.picture.findMany({
            where:{
                coworkingId:coworkingId
            }
        })
    }

    async addPicture(dto: CreatePictureDto) {
        if (typeof dto.coworkingId !== 'number') {
            throw new BadRequestException('Invalid coworkingId format');
        }
        console.log('SERVICE', dto.coworkingId);
        console.log('SERVICE', dto.linkToPicture)
        const existingCoworking = await this.prisma.coworking.findUnique({
            where: { id: dto.coworkingId }
        });

        if (!existingCoworking) {
            throw new BadRequestException('Coworking not found');
        }

        return this.prisma.picture.create({
            data: {
                linkToPicture: dto.linkToPicture,
                coworkingId: dto.coworkingId
            }
        });
    }

    async updatePicture(id:number, dto: UpdatePictureDto) {
        const existingPicture = await this.prisma.picture.findUnique({
            where: { id: id },
        });

        const existingCoworking = await this.prisma.coworking.findUnique({
            where:{id:dto.coworkingId}
        })

        if (!existingPicture) {
            throw new BadRequestException('Picture not found');
        }

        if(!existingCoworking){
            throw new BadRequestException('Coworking not found');
        }


        const duplicatePicture = await this.prisma.picture.findFirst({
            where: {
                linkToPicture: dto.linkToPicture,
                NOT: { id: id },
            },
        });


        if (duplicatePicture) {
            throw new BadRequestException('Duplicate picture');
        }

        const updatedPicture = await this.prisma.picture.update({
            where: { id: id },
            data: {
                linkToPicture: dto.linkToPicture,
                coworkingId: dto.coworkingId,
            },
        });

        return updatedPicture;
    }

    async deletePicture(id:number, dto: DeletePictureDto){
        const existingPicture = await this.prisma.picture.findUnique({
            where: { id: id },
        });

        if (!existingPicture) {
            throw new BadRequestException('Picture not found');
        }

        await this.prisma.picture.delete({
            where:{id:id}
        })

        return { message: 'Picture successfully deleted' };
    }


}
